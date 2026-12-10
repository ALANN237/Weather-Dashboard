# Weather Dashboard

[![CI](https://github.com/ALANN237/Weather-Dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/ALANN237/Weather-Dashboard/actions/workflows/ci.yml)
[![Licence : MIT](https://img.shields.io/badge/licence-MIT-blue.svg)](LICENSE)
[![Node.js ≥ 22.12](https://img.shields.io/badge/node-%E2%89%A522.12-339933.svg)](https://nodejs.org/)

Tableau de bord météo pédagogique et prêt pour un portfolio : recherche d'une
ville, météo actuelle détaillée, prévisions sur 5 jours visualisées avec un
graphique interactif et **carte météo 3D** (globe, relief, satellite et couches
OpenWeatherMap). Application web statique (Vite + JavaScript ES2020) compatible
**OpenWeatherMap** (avec clé) et **Open-Meteo** (gratuit, sans clé).

Application de démonstration prête à déployer sur Vercel, Netlify ou GitHub Pages.

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Stack technique](#stack-technique)
- [Architecture](#architecture)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Configuration du fournisseur météo](#configuration-du-fournisseur-météo)
- [Scripts](#scripts)
- [API météo](#api-météo)
- [Tests](#tests)
- [Déploiement](#déploiement)
- [Sécurité](#sécurité)
- [Accessibilité & i18n](#accessibilité--i18n)
- [Roadmap](#roadmap)
- [Licence & crédits](#licence--crédits)

## Fonctionnalités

- **Recherche par ville** : validation côté client, recherche au clic ou avec
  `Entrée`, bouton désactivé pendant l'appel.
- **Géolocalisation** : bouton « Ma position » avec gestion du refus de permission
  et repli sur la saisie manuelle.
- **Météo actuelle** : ville/pays, heure locale calculée via le fuseau renvoyé par
  l'API, température et ressenti en °C, condition + icône SVG locale, humidité,
  vent (m/s → km/h), pression, visibilité, lever/coucher du soleil.
- **Prévisions** : points 3 h OpenWeatherMap transformés et affichés dans un
  graphique **Chart.js** ; filtres 24 h / 48 h / 5 jours, tooltips, résumé
  textuel de la tendance pour l'accessibilité.
- **Carte météo 3D** : vue **MapLibre GL JS** centrée sur la ville, bascule
  globe/plan incliné avec relief, fond cartographique ou satellite, marqueur et
  popup météo. Couches superposables : **radar temps réel RainViewer (sans clé)**,
  puis températures, précipitations, nuages, vent et pression via les tuiles
  OpenWeatherMap (directes ou proxy).
- **Mode sans clé** : si aucune clé ni proxy n'est configuré, l'app bascule
  automatiquement sur **Open-Meteo** (géocodage + météo actuelle + prévisions),
  avec descriptions et icônes FR/EN.
- **Gestion des erreurs** : ville introuvable, réseau, timeout (10 s), clé
  invalide, limite d'API (429), erreur serveur ; bouton « Réessayer » et
  conservation du dernier état affiché.
- **UX** : loader, cache de session de 10 minutes, historique local des
  recherches (avec datalist), mode sombre persistant, interface FR/EN.
- **Responsive & accessibilité** : grille fluide, focus visible, contrastes
  WCAG AA, `aria-live`, navigation clavier, respect de `prefers-reduced-motion`.

## Stack technique

| Élément      | Choix                                              |
| ------------ | -------------------------------------------------- |
| Frontend     | HTML5, CSS3 (Grid/Flexbox), JavaScript ES2020+      |
| Build        | [Vite](https://vite.dev/)                          |
| Graphiques   | [Chart.js](https://www.chartjs.org/) 4              |
| Carte 3D     | [MapLibre GL JS](https://maplibre.org/) 6          |
| Fonds/Sources| OpenFreeMap (vecteur), Mapterhorn (relief), EOX (Sentinel-2), RainViewer (radar) |
| API météo    | [OpenWeatherMap](https://openweathermap.org/) (clé) ou [Open-Meteo](https://open-meteo.com/) (sans clé) |
| Tests        | [Vitest](https://vitest.dev/) + jsdom              |
| Qualité      | ESLint 9 (flat config)                             |
| CI           | GitHub Actions                                     |
| Déploiement  | Vercel (serverless proxy) — Netlify/GitHub Pages possibles |

## Architecture

```text
.Weather Dashboard
├── api/
│   ├── weather.js            # Proxy serverless Vercel (clé côté serveur)
│   └── tiles.js              # Proxy des tuiles météo (clé côté serveur)
├── public/
│   └── favicon.svg
├── src/
│   ├── api/
│   │   ├── errors.js         # WeatherError partagée
│   │   ├── openMeteoService.js # fournisseur sans clé (géocodage + météo)
│   │   └── weatherService.js # fetch, timeout, cache, mapping erreurs OWM
│   ├── styles/
│   │   └── main.css          # thèmes clair/sombre, responsive
│   ├── ui/
│   │   ├── chart.js          # configuration Chart.js
│   │   ├── history.js        # historique localStorage
│   │   ├── map3d.js          # carte MapLibre 3D (globe, relief, couches)
│   │   ├── render.js         # rendu de la météo actuelle
│   │   └── theme.js          # bascule & persistance du thème
│   ├── utils/
│   │   ├── datetime.js       # heure locale de la ville
│   │   ├── mapTiles.js       # couches & URL des tuiles météo
│   │   ├── transform.js      # transformation JSON → modèle client
│   │   ├── units.js          # conversions d'unités
│   │   ├── weatherIcons.js   # mapping icônes OWM → SVG locaux
│   │   └── wmo.js            # codes WMO Open-Meteo → descriptions/icônes
│   ├── config.js             # lecture des variables Vite
│   ├── i18n.js               # ressources FR/EN
│   └── main.js               # orchestration / événements UI
├── tests/                    # tests unitaires Vitest
├── .github/workflows/ci.yml
├── .env.example
├── config.example.js
├── vercel.json
└── index.html
```

## Prérequis

- **Node.js ≥ 22.12** et npm.
- **Aucune clé requise** : l'app fonctionne avec Open-Meteo.
- Optionnel : un **compte OpenWeatherMap** gratuit et une clé API pour utiliser
  OWM et les couches météo de la carte 3D.

## Installation

```bash
git clone https://github.com/ALANN237/Weather-Dashboard.git
cd "Weather Dashboard"
npm install
```

L'application démarre immédiatement en mode **Open-Meteo**, sans fichier `.env`.
Pour utiliser OpenWeatherMap, copiez `.env.example` vers `.env` et renseignez
votre clé :

```dotenv
VITE_OPENWEATHER_API_KEY=votre_cle
```

Puis lancez le serveur de développement :

```bash
npm run dev
```

L'application est disponible sur <http://localhost:5173>.

> Les variables `VITE_*` sont lues au démarrage : redémarrez Vite après avoir
> créé ou modifié `.env`.

## Configuration du fournisseur météo

Trois modes sont supportés ; le choix est automatique.

### 0. Sans clé — Open-Meteo (par défaut)

Si `VITE_OPENWEATHER_API_KEY` et `VITE_WEATHER_PROXY_URL` sont absents,
`config.provider` vaut `open-meteo`. Le service `src/api/openMeteoService.js`
géocode la ville puis récupère la météo actuelle et les prévisions horaires
(échantillonnées toutes les 3 h). Le **radar temps réel RainViewer** reste
disponible sur la carte ; seules les couches OWM nécessitent une clé.

### 1. Développement local — appel direct OpenWeatherMap

`.env` contient `VITE_OPENWEATHER_API_KEY`. L'application appelle directement
OpenWeatherMap. **La clé est visible dans le navigateur** : acceptable en local,
déconseillé en production publique.

### 2. Production — proxy serverless (recommandé)

Le fichier `api/weather.js` est une fonction serverless Vercel qui relaie les
appels et lit la clé dans `OPENWEATHER_API_KEY` (variable d'environnement
serveur). Le client appelle alors `/api/weather`.

1. Ajoutez `VITE_WEATHER_PROXY_URL=/api/weather` dans `.env` (ou dans les
   variables de build du dashboard de déploiement).
2. Renseignez `OPENWEATHER_API_KEY` dans les variables d'environnement du projet
   Vercel.
3. Ne mettez **jamais** la clé dans `.env` commité (`.env` est ignoré par git).

Le proxy applique un cache mémoire de 10 minutes, limite les endpoints à
`weather` et `forecast`, et valide les paramètres.

Pour la carte, `api/tiles.js` relaie les tuiles OpenWeatherMap (`temp_new`,
`precipitation_new`, `clouds_new`, `wind_new`, `pressure_new`) en validant le
niveau de zoom et les coordonnées. La carte l'utilise automatiquement lorsque
`VITE_WEATHER_PROXY_URL` est défini.

> Alternative sans Vercel : `config.example.js` montre un mode « clé en dur »
> pour un déploiement statique simple (GitHub Pages), mais la clé reste exposée
> côté client. Pour une clé réellement secrète, utilisez un proxy serveur.

### Variables

| Variable                  | Mode        | Rôle                                        |
| ------------------------- | ----------- | ------------------------------------------- |
| `VITE_WEATHER_PROVIDER`   | tous        | Force `openweathermap` ou `open-meteo`      |
| `VITE_OPENWEATHER_API_KEY`| direct      | Clé API utilisée par le navigateur          |
| `VITE_WEATHER_API_KEY`    | direct      | Alias accepté pour la clé API               |
| `VITE_WEATHER_PROXY_URL`  | proxy       | URL de base des proxys (météo + tuiles)     |
| `OPENWEATHER_API_KEY`     | proxy       | Clé API côté serveur (Vercel)               |

Sans aucune de ces variables, le mode `open-meteo` est utilisé.

## Scripts

| Commande             | Description                              |
| -------------------- | ---------------------------------------- |
| `npm run dev`        | Serveur de développement Vite            |
| `npm run build`      | Build de production dans `dist/`         |
| `npm run preview`    | Prévisualisation du build                |
| `npm test`           | Tests unitaires (Vitest, exécution unique) |
| `npm run test:watch` | Tests en mode watch                      |
| `npm run test:coverage` | Rapport de couverture                |
| `npm run lint`       | Analyse ESLint                           |
| `npm run lint:fix`   | ESLint avec correction automatique       |

## API météo

### OpenWeatherMap (si clé/proxy)

```http
GET https://api.openweathermap.org/data/2.5/weather?q={city}&appid={KEY}&units=metric&lang=fr
GET https://api.openweathermap.org/data/2.5/forecast?q={city}&appid={KEY}&units=metric&lang=fr
GET https://tile.openweathermap.org/map/{layer}/{z}/{x}/{y}.png?appid={KEY}
```

### Open-Meteo (sans clé, par défaut)

```http
GET https://geocoding-api.open-meteo.com/v1/search?name={city}&count=1&language=fr
GET https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=...&hourly=...&daily=...&timezone=auto
```

### RainViewer (radar, sans clé)

```http
GET https://api.rainviewer.com/public/weather-maps.json
GET https://tilecache.rainviewer.com/v2/radar/{frame}/256/{z}/{x}/{y}/4/1_1.png
```

La carte sélectionne automatiquement la dernière image radar observée et la
rafraîchit toutes les 5 minutes.

Le service `src/api/openMeteoService.js` convertit les codes WMO en descriptions
et icônes via `src/utils/wmo.js`, reconstruit les timestamps UNIX à partir de
`utc_offset_seconds`, puis produit le même modèle client que OpenWeatherMap
(points de prévision toutes les 3 h).

Le service OWM (`src/api/weatherService.js`) :

- ajoute un **timeout de 10 s** via `AbortController` ;
- met en cache les réponses 10 minutes dans `sessionStorage` ;
- mappe les statuts HTTP vers des codes métier (`CITY_NOT_FOUND`, `UNAUTHORIZED`,
  `RATE_LIMITED`, `TIMEOUT`, `NETWORK`, `SERVER`) ;
- transforme le JSON en modèle client via `src/utils/transform.js`.

Les tuiles météo passent par `src/utils/mapTiles.js` : en mode direct, l'URL
contient `appid` ; en mode proxy, elle pointe vers
`/api/tiles?layer={layer}&z={z}&x={x}&y={y}`. Sans clé ni proxy, les couches
météo sont désactivées et un message l'indique dans la carte.

Modèle client simplifié :

```js
{
  city: { name: "Paris", country: "FR", timezone: 7200 },
  current: { temp: 18.5, humidity: 72, wind_kmh: 15, description: "Ciel dégagé", icon: "01d", ... },
  forecast: { points: [{ dt, temp, icon, description, pop, timezone }] }
}
```

> Les heures locales sont calculées en décalant le timestamp UNIX du `timezone`
> renvoyé par l'API, puis en lisant les composantes UTC (voir
> `src/utils/datetime.js`).

## Tests

```bash
npm test
npm run test:coverage
```

Couverture actuelle :

- conversions d'unités ;
- calculs de date/heure locale et clés de jour ;
- transformation météo actuelle / prévisions, filtrage par période, agrégation
  journalière et résumé de tendance ;
- service API : succès, mode proxy, clé manquante, 404, 401, 429, réseau,
  timeout, cache ;
- Open-Meteo : géocodage, transformation WMO, fuseaux, cache, erreurs ;
- utilitaires de tuiles météo (couches, templates direct/proxy) ;
- proxy `api/tiles.js` : validation, cache HTTP, erreurs amont ;
- i18n FR/EN.

Tests E2E (Cypress/Playwright) et audit Lighthouse/axe sont recommandés en
complément avant une mise en production (voir la checklist ci-dessous).

## Déploiement

### Vercel (recommandé, avec proxy)

1. Importez le dépôt dans Vercel (framework détecté : Vite).
2. Variables d'environnement :
   - `OPENWEATHER_API_KEY` = votre clé ;
   - `VITE_WEATHER_PROXY_URL` = `/api/weather`.
3. Déployez. `vercel.json` configure le build, les headers de sécurité et les
   fonctions `api/weather.js` et `api/tiles.js` (cache HTTP + maxDuration).

La carte 3D utilise les mêmes variables : en production, `VITE_WEATHER_PROXY_URL`
fait passer à la fois les données météo et les tuiles par le serveur.

Test local du proxy : `npx vercel dev` puis `npm run dev` avec
`VITE_WEATHER_PROXY_URL=/api/weather`.

### Netlify / GitHub Pages

Le build Vite est statique. Sans fonction serverless, l'app fonctionne déjà en
mode **Open-Meteo** (aucune clé). Pour OpenWeatherMap, utilisez le mode direct
(`VITE_OPENWEATHER_API_KEY`) et acceptez que la clé soit présente dans le bundle.
Configurez la commande de build `npm run build` et le dossier de publication
`dist`.

## Sécurité

- La clé API n'est **jamais** commitée : `.env` et `config.js` sont dans
  `.gitignore`. Le mode Open-Meteo par défaut n'utilise aucun secret.
- `config.example.js` et `.env.example` servent de modèles sans valeur réelle.
- Le workflow CI lance **gitleaks** pour détecter les secrets.
- En production publique, préférez le **proxy serverless** pour garder la clé
  côté serveur.
- La fonction proxy restreint les endpoints et la longueur des paramètres ; le
  proxy de tuiles n'autorise que les cinq couches météo et valide `z`/`x`/`y`.

### Checklist avant mise en production

- [ ] README complet et `.env.example` / `config.example.js` présents.
- [ ] `.gitignore` couvre `.env`, `config.js`, `node_modules`, `dist`.
- [ ] Aucun secret dans l'historique Git (`gitleaks detect` / `trufflehog`).
- [ ] `npm run lint`, `npm test` et `npm run build` verts.
- [ ] Cache et timeout vérifiés ; message utilisateur pour 429.
- [ ] Audit accessibilité (Lighthouse / axe) et test responsive.
- [ ] Carte 3D vérifiée (globe/plan, relief, couches, mode sombre).
- [ ] URL de démo à jour dans ce README.

## Accessibilité & i18n

- Rôles ARIA (`status`, `alert`), labels explicites, `aria-live` pour le loader,
  le statut et les erreurs.
- Focus visible, lien d'évitement, navigation clavier complète.
- Couleurs contrastées en clair et sombre ; graphique accompagné d'un résumé
  textuel de la tendance.
- Architecture i18n prête pour FR/EN (`src/i18n.js`), bascule dans l'en-tête.

## Roadmap

- [ ] Tests E2E Cypress (recherche → météo → graphique).
- [ ] Autocomplétion via l'API de géocodage OpenWeatherMap.
- [ ] Export image du graphique.
- [ ] Mode PWA / hors-ligne pour le dernier état affiché.
- [ ] Backoff exponentiel automatique sur 429.

## Licence & crédits

Distribué sous licence **MIT** (voir `LICENSE`).

- Données météo : [OpenWeatherMap](https://openweathermap.org/) et
  [Open-Meteo](https://open-meteo.com/) — merci de respecter leurs conditions
  d'utilisation et d'attribution.
- Radar : [RainViewer](https://www.rainviewer.com/).
- Graphiques : [Chart.js](https://www.chartjs.org/).
- Carte 3D : [MapLibre GL JS](https://maplibre.org/), fond vectoriel
  [OpenFreeMap](https://openfreemap.org/), relief
  [Mapterhorn](https://mapterhorn.com/) et imagerie satellite
  [EOX Sentinel-2](https://s2maps.eu/). Données cartographiques
  © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Build : [Vite](https://vite.dev/).
