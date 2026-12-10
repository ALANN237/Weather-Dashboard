/**
 * Conversions d'unités utilisées par l'API OpenWeatherMap.
 */

export function round1(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
}

export function msToKmh(metersPerSecond) {
  const n = Number(metersPerSecond);
  return Number.isFinite(n) ? n * 3.6 : 0;
}

export function mToKm(meters) {
  const n = Number(meters);
  return Number.isFinite(n) ? Math.round(n / 100) / 10 : 0;
}
