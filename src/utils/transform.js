import { mToKm, msToKmh, round1 } from './units.js';
import { localDateKey } from './datetime.js';

export function capitalize(value = '') {
  const text = String(value);
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function mostFrequent(counter) {
  let best = null;
  let bestCount = -1;
  for (const [key, count] of Object.entries(counter)) {
    if (count > bestCount) {
      best = key;
      bestCount = count;
    }
  }
  return best;
}

/**
 * Réponse `/data/2.5/weather` -> modèle client.
 */
export function transformCurrent(raw) {
  if (!raw || !raw.main || !Array.isArray(raw.weather) || raw.weather.length === 0) {
    throw new TypeError('Payload météo actuelle invalide');
  }

  const timezone = Number.isFinite(raw.timezone) ? raw.timezone : 0;
  const dt = Number(raw.dt) || 0;
  const weather = raw.weather[0];

  return {
    city: {
      name: raw.name ?? '',
      country: raw.sys?.country ?? '',
      timezone,
      id: raw.id ?? null,
      coordinates: raw.coord ? { lat: raw.coord.lat, lon: raw.coord.lon } : null,
    },
    current: {
      temp: round1(raw.main.temp),
      feelsLike: round1(raw.main.feels_like ?? raw.main.temp),
      tempMin: round1(raw.main.temp_min ?? raw.main.temp),
      tempMax: round1(raw.main.temp_max ?? raw.main.temp),
      humidity: raw.main.humidity ?? null,
      pressure: raw.main.pressure ?? null,
      wind_kmh: Math.round(msToKmh(raw.wind?.speed ?? 0)),
      windDeg: raw.wind?.deg ?? null,
      visibility_km: mToKm(raw.visibility),
      description: capitalize(weather.description ?? ''),
      icon: weather.icon ?? '01d',
      dt,
      timezone,
      datetime: new Date((dt + timezone) * 1000).toISOString().slice(0, 19),
      sunrise: raw.sys?.sunrise ?? null,
      sunset: raw.sys?.sunset ?? null,
      clouds: raw.clouds?.all ?? null,
    },
  };
}

/**
 * Réponse `/data/2.5/forecast` (points 3 h) -> modèle client.
 */
export function transformForecast(raw) {
  const list = Array.isArray(raw?.list) ? raw.list : [];
  const timezone = Number.isFinite(raw?.city?.timezone) ? raw.city.timezone : 0;

  const points = list.map((item) => ({
    dt: Number(item.dt) || 0,
    timezone,
    temp: round1(item.main?.temp),
    tempMin: round1(item.main?.temp_min ?? item.main?.temp),
    tempMax: round1(item.main?.temp_max ?? item.main?.temp),
    icon: item.weather?.[0]?.icon ?? '01d',
    description: capitalize(item.weather?.[0]?.description ?? ''),
    pop: Math.round((item.pop ?? 0) * 100),
  }));

  return {
    city: {
      name: raw?.city?.name ?? '',
      country: raw?.city?.country ?? '',
      timezone,
    },
    points,
  };
}

/**
 * Garde les points compris dans la fenêtre [premier point, premier point + N h].
 * 120 h (5 jours) conserve toute la série.
 */
export function filterPointsByRange(points = [], hours = 24) {
  if (!Array.isArray(points) || points.length === 0) return [];
  if (hours >= 120) return points.slice();
  const start = points[0].dt;
  const limit = start + hours * 3600;
  return points.filter((point) => point.dt <= limit);
}

/**
 * Résumé textuel (accessible) de la tendance des températures.
 */
export function summarizeTrend(points = []) {
  if (!Array.isArray(points) || points.length === 0) {
    return { min: 0, max: 0, delta: 0, direction: 'stable', first: 0, last: 0 };
  }
  const temps = points.map((point) => point.temp);
  const first = temps[0];
  const last = temps[temps.length - 1];
  const delta = round1(last - first);
  const direction = delta > 1 ? 'rising' : delta < -1 ? 'falling' : 'stable';

  return {
    min: round1(Math.min(...temps)),
    max: round1(Math.max(...temps)),
    first,
    last,
    delta,
    direction,
  };
}

/**
 * Agrège les points 3 h en séries journalières (heure locale de la ville).
 */
export function aggregateDaily(points = []) {
  const groups = new Map();

  for (const point of points) {
    const key = localDateKey(point.dt, point.timezone ?? 0);
    let group = groups.get(key);
    if (!group) {
      group = {
        dateKey: key,
        temps: [],
        min: Infinity,
        max: -Infinity,
        icons: {},
        descriptions: {},
        pops: [],
      };
      groups.set(key, group);
    }
    group.temps.push(point.temp);
    group.min = Math.min(group.min, point.temp);
    group.max = Math.max(group.max, point.temp);
    group.icons[point.icon] = (group.icons[point.icon] ?? 0) + 1;
    if (point.description) {
      group.descriptions[point.description] = (group.descriptions[point.description] ?? 0) + 1;
    }
    group.pops.push(point.pop ?? 0);
  }

  return [...groups.values()].map((group) => ({
    dateKey: group.dateKey,
    tempMin: round1(group.min),
    tempMax: round1(group.max),
    tempAvg: round1(group.temps.reduce((sum, temp) => sum + temp, 0) / group.temps.length),
    icon: mostFrequent(group.icons) ?? '01d',
    description: mostFrequent(group.descriptions) ?? '',
    pop: Math.max(0, ...group.pops),
  }));
}
