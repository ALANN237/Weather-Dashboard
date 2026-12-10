const dictionaries = {
  fr: {
    'app.subtitle': "Météo actuelle et prévisions en un coup d'œil",
    'header.geo': 'Ma position',
    'search.title': 'Rechercher une ville',
    'search.label': 'Nom de la ville',
    'search.placeholder': 'Ex. Paris, Lyon, Montréal…',
    'search.button': 'Rechercher',
    'search.empty': "Veuillez saisir le nom d'une ville.",
    'search.invalid': 'Le nom contient des caractères non valides.',
    'weather.now': 'Maintenant',
    'forecast.title': 'Prévisions',
    'forecast.aria': 'Graphique des températures prévues sur la période sélectionnée',
    'forecast.series': 'Température',
    'map.title': 'Vue 3D',
    'map.subtitle': 'Carte météo interactive en relief',
    'map.loading': 'Chargement de la carte 3D…',
    'map.error': 'La carte 3D n’a pas pu être chargée.',
    'map.unavailable': 'Radar en direct actif · couches OWM avec clé API.',
    'map.recenter': 'Recentrer',
    'map.plan': 'Plan 3D',
    'map.globe': 'Globe',
    'map.map': 'Carte',
    'map.satellite': 'Satellite',
    'map.projectionLabel': 'Projection de la carte',
    'map.basemapLabel': 'Fond de carte',
    'map.layerLabel': 'Couche météo',
    'map.layer.none': 'Aucune',
    'map.layer.radar': 'Radar en direct',
    'map.layer.temp': 'Température',
    'map.layer.rain': 'Précipitations',
    'map.layer.clouds': 'Nuages',
    'map.layer.wind': 'Vent',
    'map.layer.pressure': 'Pression',
    'map.aria': 'Carte météo interactive en trois dimensions',
    'metrics.humidity': 'Humidité',
    'metrics.wind': 'Vent',
    'metrics.pressure': 'Pression',
    'metrics.visibility': 'Visibilité',
    'metrics.sunrise': 'Lever du soleil',
    'metrics.sunset': 'Coucher du soleil',
    'metrics.feelsLike': 'Ressenti',
    'history.title': 'Recherches récentes',
    'history.clear': 'Effacer',
    'status.loading': 'Chargement des données météo…',
    'status.updated': 'Données météo mises à jour.',
    'error.title': 'Oups, un problème est survenu',
    'error.cityNotFound': 'Aucune ville trouvée. Vérifiez l’orthographe ou essayez une autre ville.',
    'error.network': 'Erreur de connexion. Vérifiez votre réseau et réessayez.',
    'error.unauthorized': 'Clé API invalide ou non configurée. Consultez le README.',
    'error.rateLimited': 'Limite d’appels API atteinte. Patientez une minute avant de réessayer.',
    'error.timeout': 'La requête a expiré. Réessayez.',
    'error.server': 'Le service météo est momentanément indisponible. Réessayez plus tard.',
    'error.generic': 'Une erreur est survenue. Réessayez plus tard.',
    'error.missingKey':
      'Aucune clé API configurée. Ajoutez VITE_OPENWEATHER_API_KEY ou utilisez le proxy serverless.',
    'error.geoDenied': 'Géolocalisation refusée. Saisissez une ville manuellement.',
    'error.geoUnavailable': 'Position indisponible. Saisissez une ville manuellement.',
    'error.retry': 'Réessayer',
    'chart.summary.rising': 'Tendance à la hausse',
    'chart.summary.falling': 'Tendance à la baisse',
    'chart.summary.stable': 'Températures stables',
    'chart.summary.text': '{trend} : de {min} °C à {max} °C sur la période affichée.',
    'footer.dataOpenWeatherMap': 'Données : OpenWeatherMap',
    'footer.dataOpenMeteo': 'Données : Open-Meteo',
    'footer.built': 'Projet portfolio — démo pédagogique',
    'units.kmh': 'km/h',
    'units.km': 'km',
    'units.hpa': 'hPa',
    'theme.toDark': 'Activer le mode sombre',
    'theme.toLight': 'Activer le mode clair',
    'lang.switch': "Switch to English",
  },
  en: {
    'app.subtitle': 'Current weather and forecast at a glance',
    'header.geo': 'My location',
    'search.title': 'Search for a city',
    'search.label': 'City name',
    'search.placeholder': 'e.g. Paris, London, New York…',
    'search.button': 'Search',
    'search.empty': 'Please enter a city name.',
    'search.invalid': 'The name contains invalid characters.',
    'weather.now': 'Now',
    'forecast.title': 'Forecast',
    'forecast.aria': 'Line chart of forecast temperatures over the selected period',
    'forecast.series': 'Temperature',
    'map.title': '3D view',
    'map.subtitle': 'Interactive weather map in relief',
    'map.loading': 'Loading the 3D map…',
    'map.error': 'The 3D map could not be loaded.',
    'map.unavailable': 'Live radar active · OWM layers with an API key.',
    'map.recenter': 'Recenter',
    'map.plan': '3D map',
    'map.globe': 'Globe',
    'map.map': 'Map',
    'map.satellite': 'Satellite',
    'map.projectionLabel': 'Map projection',
    'map.basemapLabel': 'Base map',
    'map.layerLabel': 'Weather layer',
    'map.layer.none': 'None',
    'map.layer.radar': 'Live radar',
    'map.layer.temp': 'Temperature',
    'map.layer.rain': 'Precipitation',
    'map.layer.clouds': 'Clouds',
    'map.layer.wind': 'Wind',
    'map.layer.pressure': 'Pressure',
    'map.aria': 'Interactive three-dimensional weather map',
    'metrics.humidity': 'Humidity',
    'metrics.wind': 'Wind',
    'metrics.pressure': 'Pressure',
    'metrics.visibility': 'Visibility',
    'metrics.sunrise': 'Sunrise',
    'metrics.sunset': 'Sunset',
    'metrics.feelsLike': 'Feels like',
    'history.title': 'Recent searches',
    'history.clear': 'Clear',
    'status.loading': 'Loading weather data…',
    'status.updated': 'Weather data updated.',
    'error.title': 'Oops, something went wrong',
    'error.cityNotFound': 'No city found. Check the spelling or try another city.',
    'error.network': 'Connection error. Check your network and try again.',
    'error.unauthorized': 'Invalid or missing API key. See the README.',
    'error.rateLimited': 'API call limit reached. Wait a minute before retrying.',
    'error.timeout': 'The request timed out. Please try again.',
    'error.server': 'The weather service is temporarily unavailable. Try again later.',
    'error.generic': 'Something went wrong. Please try again later.',
    'error.missingKey': 'No API key configured. Add VITE_OPENWEATHER_API_KEY or use the serverless proxy.',
    'error.geoDenied': 'Geolocation denied. Enter a city manually.',
    'error.geoUnavailable': 'Position unavailable. Enter a city manually.',
    'error.retry': 'Retry',
    'chart.summary.rising': 'Upward trend',
    'chart.summary.falling': 'Downward trend',
    'chart.summary.stable': 'Stable temperatures',
    'chart.summary.text': '{trend}: from {min} °C to {max} °C over the displayed period.',
    'footer.dataOpenWeatherMap': 'Data: OpenWeatherMap',
    'footer.dataOpenMeteo': 'Data: Open-Meteo',
    'footer.built': 'Portfolio project — educational demo',
    'units.kmh': 'km/h',
    'units.km': 'km',
    'units.hpa': 'hPa',
    'theme.toDark': 'Enable dark mode',
    'theme.toLight': 'Enable light mode',
    'lang.switch': 'Passer en français',
  },
};

const supported = Object.keys(dictionaries);
let currentLang = 'fr';

export function setLang(lang) {
  currentLang = supported.includes(lang) ? lang : 'fr';
  return currentLang;
}

export function getLang() {
  return currentLang;
}

export function t(key, vars = {}) {
  const dict = dictionaries[currentLang] ?? dictionaries.fr;
  let str = dict[key] ?? dictionaries.fr[key] ?? key;
  for (const [name, value] of Object.entries(vars)) {
    str = str.split(`{${name}}`).join(String(value));
  }
  return str;
}

export function applyTranslations(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  root.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
  });
  document.documentElement.lang = currentLang;
}
