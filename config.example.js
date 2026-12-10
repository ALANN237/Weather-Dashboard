/**
 * Exemple de configuration pour un déploiement simple (sans variables d'env).
 *
 * 1. Copiez ce fichier vers `config.js` (ignoré par git).
 * 2. Renseignez votre clé OpenWeatherMap.
 *
 * /!\ Pour une SPA publique, cette clé finit dans le bundle et reste
 * visible des utilisateurs. Préférez `VITE_OPENWEATHER_API_KEY` en local
 * et le proxy serverless `api/weather.js` en production.
 */
export const API_KEY = 'YOUR_OPENWEATHERMAP_API_KEY';
