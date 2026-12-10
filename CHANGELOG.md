# Changelog

Toutes les évolutions notables de ce projet sont documentées ici.
Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le
projet adhère au [versionnage sémantique](https://semver.org/lang/fr/).

## [1.1.1] - 2026-12-10

### Modifié

- Workflow CI et prérequis alignés sur Node.js 22.12+, version minimale requise
  par Vitest 5.
- Ajout d'un fichier `.nvmrc` pour harmoniser les environnements locaux.

### Corrigé

- `src/config.js` n'est plus exclu par `.gitignore` : le motif ne cible plus que
  le fichier de configuration local à la racine.

## [1.1.0] - 2026-12-10

### Ajouté

- Mode sans clé **Open-Meteo** (géocodage, météo actuelle, prévisions 3 h,
  descriptions/icônes WMO FR/EN) activé automatiquement sans configuration.
- Vue météo 3D interactive (MapLibre GL JS) : globe ou plan incliné, terrain en
  relief, fond cartographique ou satellite, marqueur de la ville et popup météo.
- Couches météo OpenWeatherMap superposables : températures, précipitations,
  nuages, vent et pression.
- Radar temps réel **RainViewer** disponible sans clé, rafraîchi toutes les
  5 minutes.
- Proxy serverless optionnel `api/tiles.js` pour garder la clé API côté serveur
  lors du chargement des tuiles.
- Contrôles de carte accessibles (projection, fond, couche, recentrage) et libellés
  FR/EN.
- Tests des utilitaires de tuiles et du proxy `api/tiles.js`.

### Modifié

- Chargement différé du module 3D pour préserver le bundle initial.
- Attribution et documentation des fournisseurs de fonds cartographiques.

## [1.0.0] - 2026-12-10

### Ajouté

- Recherche d'une ville par nom avec validation et historique local (localStorage).
- Géolocalisation optionnelle (`navigator.geolocation`) avec gestion des permissions.
- Météo actuelle : ville/pays, date et heure locales, température, ressenti,
  condition, icône, humidité, vent, pression, visibilité, lever et coucher du soleil.
- Prévisions OpenWeatherMap 5 jours / 3 h avec graphique Chart.js interactif.
- Filtres de période 24 h / 48 h / 5 jours et résumé textuel accessible de la tendance.
- Loader, désactivation des boutons pendant les appels, cache de session 10 minutes.
- Gestion des erreurs : ville introuvable, réseau, timeout, clé invalide, limite API, 5xx.
- Mode sombre avec persistance, interface FR/EN, styles responsive et WCAG AA.
- Proxy serverless Vercel (`api/weather.js`) pour garder la clé API côté serveur.
- Tests unitaires Vitest, ESLint, workflow GitHub Actions et configuration de déploiement.
