/**
 * Couches météo OpenWeatherMap disponibles sous forme de tuiles raster.
 * Référence : https://openweathermap.org/api/weathermaps
 */
export const WEATHER_LAYERS = {
  temp: 'temp_new',
  rain: 'precipitation_new',
  clouds: 'clouds_new',
  wind: 'wind_new',
  pressure: 'pressure_new',
};

export const WEATHER_LAYER_KEYS = Object.keys(WEATHER_LAYERS);

export function hasWeatherTiles({ apiKey = '', proxyUrl = '' } = {}) {
  return Boolean(apiKey || proxyUrl);
}

function tilesProxyUrl(proxyUrl) {
  return proxyUrl.replace(/\/weather\/?$/, '/tiles') || '/api/tiles';
}

/**
 * Construit le modèle d'URL de tuiles utilisé par MapLibre.
 * - avec une clé : appel direct à OpenWeatherMap (visible côté client) ;
 * - avec un proxy : les tuiles passent par `/api/tiles` et la clé reste serveur.
 * Retourne `null` si la couche est inconnue ou si rien n'est configuré.
 */
export function resolveTileTemplate(layerKey, { apiKey = '', proxyUrl = '' } = {}) {
  const layer = WEATHER_LAYERS[layerKey];
  if (!layer) return null;

  if (apiKey) {
    return `https://tile.openweathermap.org/map/${layer}/{z}/{x}/{y}.png?appid=${encodeURIComponent(apiKey)}`;
  }

  if (proxyUrl) {
    return `${tilesProxyUrl(proxyUrl)}?layer=${layer}&z={z}&x={x}&y={y}`;
  }

  return null;
}
