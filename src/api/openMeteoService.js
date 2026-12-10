import { config } from '../config.js';
import { round1 } from '../utils/units.js';
import { describeWeatherCode, iconForWeatherCode } from '../utils/wmo.js';
import { WeatherError } from './errors.js';

const GEO_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_BASE = 'https://api.open-meteo.com/v1/forecast';
const CACHE_PREFIX = 'wd:om:v1:';

function statusToError(status) {
  if (status === 404) {
    return new WeatherError('CITY_NOT_FOUND', 'Ville introuvable (404)');
  }
  if (status === 429) {
    return new WeatherError('RATE_LIMITED', 'Limite d’appels API atteinte (429)');
  }
  if (status >= 500) {
    return new WeatherError('SERVER', `Erreur serveur météo (${status})`);
  }
  return new WeatherError('GENERIC', `Requête refusée (${status})`);
}

function cacheKeyFor(query, lang) {
  const location = query.city ? `q:${query.city.toLowerCase()}` : `c:${query.lat},${query.lon}`;
  return `${CACHE_PREFIX}${location}:${lang}`;
}

function readCache(key) {
  if (!config.cacheTtlMs) return null;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const { at, data } = JSON.parse(raw);
    if (Date.now() - at > config.cacheTtlMs) {
      sessionStorage.removeItem(key);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  if (!config.cacheTtlMs) return;
  try {
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // Quota dépassé ou stockage indisponible : le cache est optionnel.
  }
}

/** Vide le cache Open-Meteo de session. */
export function clearCache() {
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(CACHE_PREFIX))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // no-op
  }
}

async function requestJson(url, signal) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener?.('abort', onAbort, { once: true });

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw statusToError(response.status);
    }
    return await response.json();
  } catch (error) {
    if (error instanceof WeatherError) throw error;
    if (error?.name === 'AbortError') {
      throw new WeatherError('TIMEOUT', 'La requête a expiré');
    }
    throw new WeatherError('NETWORK', 'Erreur réseau lors de l’appel API');
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener?.('abort', onAbort);
  }
}

/**
 * Open-Meteo renvoie des heures locales sans décalage, plus `utc_offset_seconds`.
 * On reconstruit le timestamp UNIX UTC pour rester compatible avec le modèle.
 */
function toEpoch(localIso, offsetSeconds) {
  if (!localIso) return NaN;
  const value = String(localIso);
  const normalized = /[zZ]|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`;
  return Math.floor(Date.parse(normalized) / 1000) - Number(offsetSeconds || 0);
}

async function geocode(city, lang, signal) {
  const url = new URL(GEO_BASE);
  url.searchParams.set('name', city);
  url.searchParams.set('count', '1');
  url.searchParams.set('language', lang);
  url.searchParams.set('format', 'json');

  const data = await requestJson(url.toString(), signal);
  const hit = data?.results?.[0];
  if (!hit) {
    throw new WeatherError('CITY_NOT_FOUND', 'Ville introuvable');
  }

  return {
    id: hit.id ?? null,
    name: hit.name ?? city,
    country: hit.country_code ?? hit.country ?? '',
    lat: hit.latitude,
    lon: hit.longitude,
  };
}

async function fetchForecast(lat, lon, signal) {
  const url = new URL(FORECAST_BASE);
  url.searchParams.set('latitude', lat);
  url.searchParams.set('longitude', lon);
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m',
  );
  url.searchParams.set(
    'hourly',
    'temperature_2m,weather_code,precipitation_probability,visibility,is_day',
  );
  url.searchParams.set(
    'daily',
    'temperature_2m_max,temperature_2m_min,sunrise,sunset,weather_code',
  );
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '5');
  url.searchParams.set('wind_speed_unit', 'kmh');

  const data = await requestJson(url.toString(), signal);
  if (!data?.current || !data?.hourly || !data?.daily) {
    throw new WeatherError('SERVER', 'Réponse météo incomplète');
  }
  return data;
}

function nameFromTimezone(timezone, lang) {
  const part = String(timezone || '').split('/').pop() ?? '';
  const label = part.replace(/_/g, ' ').trim();
  if (label) return label;
  return lang === 'en' ? 'My location' : 'Ma position';
}

function transformOpenMeteo(raw, place, lang) {
  const offset = Number(raw.utc_offset_seconds) || 0;
  const current = raw.current;
  const hourly = raw.hourly;
  const daily = raw.daily;

  const rawCurrentDt = toEpoch(current.time, offset);
  const currentDt = Number.isFinite(rawCurrentDt) ? rawCurrentDt : Math.floor(Date.now() / 1000);

  const times = Array.isArray(hourly.time) ? hourly.time : [];
  let hourIndex = times.findIndex((time) => toEpoch(time, offset) >= currentDt - 1800);
  if (hourIndex < 0) hourIndex = 0;

  const visibilityMeters = Number(hourly.visibility?.[hourIndex]);
  const weatherCode = current.weather_code;
  const sunrise = toEpoch(daily.sunrise?.[0], offset);
  const sunset = toEpoch(daily.sunset?.[0], offset);

  const points = [];
  for (let index = 0; index < times.length && points.length < 40; index += 1) {
    const dt = toEpoch(times[index], offset);
    if (!Number.isFinite(dt) || dt < currentDt - 1800) continue;

    const secondsOfDay = (((dt + offset) % 86400) + 86400) % 86400;
    if (Math.floor(secondsOfDay / 3600) % 3 !== 0) continue;

    const code = hourly.weather_code?.[index];
    points.push({
      dt,
      timezone: offset,
      temp: round1(hourly.temperature_2m?.[index]),
      tempMin: round1(hourly.temperature_2m?.[index]),
      tempMax: round1(hourly.temperature_2m?.[index]),
      icon: iconForWeatherCode(code, Boolean(hourly.is_day?.[index])),
      description: describeWeatherCode(code, lang),
      pop: Math.round(hourly.precipitation_probability?.[index] ?? 0),
    });
  }

  const lat = Number(raw.latitude);
  const lon = Number(raw.longitude);
  const cityName = place.name || nameFromTimezone(raw.timezone, lang);

  return {
    current: {
      city: {
        name: cityName,
        country: place.country ?? '',
        timezone: offset,
        id: place.id ?? null,
        coordinates: {
          lat: Number.isFinite(lat) ? lat : Number(place.lat),
          lon: Number.isFinite(lon) ? lon : Number(place.lon),
        },
      },
      current: {
        temp: round1(current.temperature_2m),
        feelsLike: round1(current.apparent_temperature),
        tempMin: round1(daily.temperature_2m_min?.[0] ?? current.temperature_2m),
        tempMax: round1(daily.temperature_2m_max?.[0] ?? current.temperature_2m),
        humidity: current.relative_humidity_2m ?? null,
        pressure: current.pressure_msl ?? null,
        wind_kmh: Math.round(Number(current.wind_speed_10m) || 0),
        windDeg: current.wind_direction_10m ?? null,
        visibility_km: Number.isFinite(visibilityMeters) ? round1(visibilityMeters / 1000) : null,
        description: describeWeatherCode(weatherCode, lang),
        icon: iconForWeatherCode(weatherCode, Boolean(current.is_day)),
        dt: currentDt,
        timezone: offset,
        datetime: new Date((currentDt + offset) * 1000).toISOString().slice(0, 19),
        sunrise: Number.isFinite(sunrise) ? sunrise : null,
        sunset: Number.isFinite(sunset) ? sunset : null,
        clouds: current.cloud_cover ?? null,
      },
    },
    forecast: {
      city: { name: cityName, country: place.country ?? '', timezone: offset },
      points,
    },
  };
}

export async function getWeatherByCity(city, { lang = config.defaultLang, signal } = {}) {
  const normalized = String(city ?? '').trim();
  if (!normalized) {
    throw new WeatherError('CITY_NOT_FOUND', 'Nom de ville vide');
  }

  const key = cacheKeyFor({ city: normalized }, lang);
  const cached = readCache(key);
  if (cached) return cached;

  const place = await geocode(normalized, lang, signal);
  const raw = await fetchForecast(place.lat, place.lon, signal);
  const result = transformOpenMeteo(raw, place, lang);
  writeCache(key, result);
  return result;
}

export async function getWeatherByCoords(lat, lon, { lang = config.defaultLang, signal } = {}) {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) {
    throw new WeatherError('GENERIC', 'Coordonnées invalides');
  }

  const key = cacheKeyFor({ lat, lon }, lang);
  const cached = readCache(key);
  if (cached) return cached;

  const raw = await fetchForecast(lat, lon, signal);
  const place = { id: null, name: '', country: '', lat, lon };
  const result = transformOpenMeteo(raw, place, lang);
  writeCache(key, result);
  return result;
}
