/**
 * L'API OpenWeatherMap fournit un timestamp UNIX en UTC ainsi qu'un décalage
 * horaire (timezone, en secondes) propre à la ville. On décale le timestamp de
 * ce décalage puis on lit les composantes en UTC : on obtient ainsi l'heure
 * locale « murale » de la ville, indépendamment du fuseau du navigateur.
 */

const LOCALES = {
  fr: 'fr-FR',
  en: 'en-GB',
};

export function localeFor(lang) {
  return LOCALES[lang] ?? LOCALES.fr;
}

export function toCityDate(unixSeconds, timezoneOffsetSeconds = 0) {
  return new Date((Number(unixSeconds) + Number(timezoneOffsetSeconds)) * 1000);
}

function pad(value) {
  return String(value).padStart(2, '0');
}

export function getCityParts(unixSeconds, timezoneOffsetSeconds = 0) {
  const date = toCityDate(unixSeconds, timezoneOffsetSeconds);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    weekday: date.getUTCDay(),
  };
}

export function localDateKey(unixSeconds, timezoneOffsetSeconds = 0) {
  const { year, month, day } = getCityParts(unixSeconds, timezoneOffsetSeconds);
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function cityIsoString(unixSeconds, timezoneOffsetSeconds = 0) {
  const date = toCityDate(unixSeconds, timezoneOffsetSeconds);
  return date.toISOString().slice(0, 19);
}

export function formatCityDateTime(unixSeconds, timezoneOffsetSeconds = 0, lang = 'fr') {
  const date = toCityDate(unixSeconds, timezoneOffsetSeconds);
  return new Intl.DateTimeFormat(localeFor(lang), {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatCityClock(unixSeconds, timezoneOffsetSeconds = 0, lang = 'fr') {
  if (unixSeconds == null) return '—';
  const date = toCityDate(unixSeconds, timezoneOffsetSeconds);
  return new Intl.DateTimeFormat(localeFor(lang), {
    timeZone: 'UTC',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatForecastLabel(unixSeconds, timezoneOffsetSeconds = 0, lang = 'fr', withDate = false) {
  const date = toCityDate(unixSeconds, timezoneOffsetSeconds);
  const options = withDate
    ? { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit' }
    : { timeZone: 'UTC', weekday: 'short', hour: '2-digit' };
  return new Intl.DateTimeFormat(localeFor(lang), options).format(date);
}
