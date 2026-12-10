import { config } from '../config.js';
import { transformCurrent, transformForecast } from '../utils/transform.js';
import { WeatherError } from './errors.js';

const OWM_BASE = 'https://api.openweathermap.org/data/2.5';
const CACHE_PREFIX = 'wd:v1:';

export { WeatherError };

function statusToError(status) {
  if (status === 401 || status === 403) {
    return new WeatherError('UNAUTHORIZED', `Clé API refusée (${status})`);
  }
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

function cacheKeyFor(endpoint, query, lang) {
  const location = query.city ? `q:${query.city.toLowerCase()}` : `c:${query.lat},${query.lon}`;
  return `${CACHE_PREFIX}${endpoint}:${location}:${lang}`;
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

/** Vide le cache de session (utile pour les tests ou un rafraîchissement forcé). */
export function clearCache() {
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(CACHE_PREFIX))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // no-op
  }
}

function buildUrl(endpoint, query, lang) {
  if (config.proxyUrl) {
    const url = new URL(config.proxyUrl, window.location.origin);
    url.searchParams.set('endpoint', endpoint);
    if (query.city) {
      url.searchParams.set('q', query.city);
    } else {
      url.searchParams.set('lat', query.lat);
      url.searchParams.set('lon', query.lon);
    }
    url.searchParams.set('lang', lang);
    return url.toString();
  }

  if (!config.apiKey) {
    throw new WeatherError(
      'MISSING_KEY',
      'Aucune clé API OpenWeatherMap configurée (VITE_OPENWEATHER_API_KEY)',
    );
  }

  const url = new URL(`${OWM_BASE}/${endpoint}`);
  if (query.city) {
    url.searchParams.set('q', query.city);
  } else {
    url.searchParams.set('lat', query.lat);
    url.searchParams.set('lon', query.lon);
  }
  url.searchParams.set('appid', config.apiKey);
  url.searchParams.set('units', 'metric');
  url.searchParams.set('lang', lang);
  return url.toString();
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

async function fetchEndpoint(endpoint, query, lang, signal) {
  const key = cacheKeyFor(endpoint, query, lang);
  const cached = readCache(key);
  if (cached) return cached;

  const data = await requestJson(buildUrl(endpoint, query, lang), signal);
  writeCache(key, data);
  return data;
}

async function fetchAll(query, lang, signal) {
  const [currentRaw, forecastRaw] = await Promise.all([
    fetchEndpoint('weather', query, lang, signal),
    fetchEndpoint('forecast', query, lang, signal),
  ]);

  return {
    current: transformCurrent(currentRaw),
    forecast: transformForecast(forecastRaw),
  };
}

export async function getWeatherByCity(city, { lang = config.defaultLang, signal } = {}) {
  const normalized = String(city ?? '').trim();
  if (!normalized) {
    throw new WeatherError('CITY_NOT_FOUND', 'Nom de ville vide');
  }
  return fetchAll({ city: normalized }, lang, signal);
}

export async function getWeatherByCoords(lat, lon, { lang = config.defaultLang, signal } = {}) {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) {
    throw new WeatherError('GENERIC', 'Coordonnées invalides');
  }
  return fetchAll({ lat, lon }, lang, signal);
}
