/**
 * Traduction des codes WMO 4677 d'Open-Meteo vers les descriptions FR/EN et
 * les familles d'icônes OpenWeatherMap déjà utilisées par le rendu.
 * Référence : https://open-meteo.com/en/docs
 */

const CODES = {
  0: { fr: 'Ciel dégagé', en: 'Clear sky', icon: '01' },
  1: { fr: 'Plutôt dégagé', en: 'Mainly clear', icon: '02' },
  2: { fr: 'Partiellement nuageux', en: 'Partly cloudy', icon: '02' },
  3: { fr: 'Couvert', en: 'Overcast', icon: '04' },
  45: { fr: 'Brouillard', en: 'Fog', icon: '50' },
  48: { fr: 'Brouillard givrant', en: 'Depositing rime fog', icon: '50' },
  51: { fr: 'Bruine légère', en: 'Light drizzle', icon: '09' },
  53: { fr: 'Bruine modérée', en: 'Moderate drizzle', icon: '09' },
  55: { fr: 'Bruine dense', en: 'Dense drizzle', icon: '09' },
  56: { fr: 'Bruine verglaçante légère', en: 'Light freezing drizzle', icon: '09' },
  57: { fr: 'Bruine verglaçante dense', en: 'Dense freezing drizzle', icon: '09' },
  61: { fr: 'Pluie légère', en: 'Slight rain', icon: '10' },
  63: { fr: 'Pluie modérée', en: 'Moderate rain', icon: '10' },
  65: { fr: 'Pluie forte', en: 'Heavy rain', icon: '10' },
  66: { fr: 'Pluie verglaçante légère', en: 'Light freezing rain', icon: '10' },
  67: { fr: 'Pluie verglaçante forte', en: 'Heavy freezing rain', icon: '10' },
  71: { fr: 'Neige légère', en: 'Slight snow', icon: '13' },
  73: { fr: 'Neige modérée', en: 'Moderate snow', icon: '13' },
  75: { fr: 'Neige forte', en: 'Heavy snow', icon: '13' },
  77: { fr: 'Grains de neige', en: 'Snow grains', icon: '13' },
  80: { fr: 'Averses légères', en: 'Slight rain showers', icon: '09' },
  81: { fr: 'Averses modérées', en: 'Moderate rain showers', icon: '09' },
  82: { fr: 'Averses violentes', en: 'Violent rain showers', icon: '09' },
  85: { fr: 'Averses de neige légères', en: 'Slight snow showers', icon: '13' },
  86: { fr: 'Averses de neige fortes', en: 'Heavy snow showers', icon: '13' },
  95: { fr: 'Orage', en: 'Thunderstorm', icon: '11' },
  96: { fr: 'Orage avec grêle légère', en: 'Thunderstorm with slight hail', icon: '11' },
  99: { fr: 'Orage avec grêle forte', en: 'Thunderstorm with heavy hail', icon: '11' },
};

export function describeWeatherCode(code, lang = 'fr') {
  const entry = CODES[Number(code)];
  if (!entry) return lang === 'en' ? 'Unknown conditions' : 'Conditions inconnues';
  return lang === 'en' ? entry.en : entry.fr;
}

export function iconForWeatherCode(code, isDay = true) {
  const entry = CODES[Number(code)];
  const family = entry?.icon ?? '01';
  return `${family}${isDay ? 'd' : 'n'}`;
}
