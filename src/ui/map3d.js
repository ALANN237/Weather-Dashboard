import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { config } from '../config.js';
import { hasWeatherTiles, resolveTileTemplate } from '../utils/mapTiles.js';

const BASE_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const SATELLITE_TILES = [
  'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg',
];
const TERRAIN_URL = 'https://tiles.mapterhorn.com/tilejson.json';
const RAINVIEWER_API = 'https://api.rainviewer.com/public/weather-maps.json';
const RAINVIEWER_COLOR = 4;
const RADAR_REFRESH_MS = 5 * 60 * 1000;
const TERRAIN_EXAGGERATION = 1.35;
const DEFAULT_PITCH = 55;
const DEFAULT_BEARING = -18;
const PROJECTION_VIEW = {
  plan: { zoom: 9.6, pitch: DEFAULT_PITCH, bearing: DEFAULT_BEARING },
  globe: { zoom: 2.4, pitch: 0, bearing: 0 },
};

const state = {
  map: null,
  marker: null,
  popup: null,
  model: null,
  projection: 'plan',
  satellite: false,
  layer: hasWeatherTiles(config) ? 'temp' : 'radar',
  ready: false,
  loadTimer: null,
  radarFrame: null,
  radarTimer: null,
};

function getElements() {
  return {
    container: document.getElementById('weatherMap'),
    loader: document.getElementById('mapLoader'),
    error: document.getElementById('mapError'),
    hint: document.getElementById('mapHint'),
    select: document.getElementById('mapLayerSelect'),
    recenter: document.getElementById('mapRecenterBtn'),
    projectionButtons: Array.from(document.querySelectorAll('[data-projection]')),
    basemapButtons: Array.from(document.querySelectorAll('[data-basemap]')),
  };
}

function cityCoordinates(model) {
  const coords = model?.current?.city?.coordinates;
  if (!coords || coords.lat == null || coords.lon == null) return null;
  return [coords.lon, coords.lat];
}

function syncSegmented(buttons, attribute, value) {
  for (const button of buttons) {
    const active = button.dataset[attribute] === value;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

function patchStyle(_previousStyle, nextStyle) {
  nextStyle.projection = { type: state.projection === 'globe' ? 'globe' : 'mercator' };
  nextStyle.sources = {
    ...nextStyle.sources,
    satellite: {
      type: 'raster',
      tiles: SATELLITE_TILES,
      tileSize: 256,
      maxzoom: 13,
      attribution: 'Sentinel-2 cloudless © EOX',
    },
    terrain: {
      type: 'raster-dem',
      url: TERRAIN_URL,
      tileSize: 512,
      encoding: 'terrarium',
      attribution: 'Terrain © <a href="https://mapterhorn.com/attribution">Mapterhorn</a>',
    },
  };
  nextStyle.terrain = { source: 'terrain', exaggeration: TERRAIN_EXAGGERATION };
  nextStyle.sky = {
    'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 2, 0],
  };

  const layers = nextStyle.layers ?? [];
  const firstOverlay = layers.findIndex((layer) => layer.type === 'symbol' || layer.type === 'line');
  layers.splice(firstOverlay === -1 ? layers.length : firstOverlay, 0, {
    id: 'satellite-base',
    type: 'raster',
    source: 'satellite',
    layout: { visibility: state.satellite ? 'visible' : 'none' },
    paint: { 'raster-opacity': 1 },
  });
  nextStyle.layers = layers;

  return nextStyle;
}

function buildPopupContent(model) {
  const wrapper = document.createElement('div');
  wrapper.className = 'map-popup';

  const city = model.current.city;
  const current = model.current.current;

  const title = document.createElement('strong');
  title.className = 'map-popup__title';
  title.textContent = city.country ? `${city.name}, ${city.country}` : city.name;

  const temp = document.createElement('span');
  temp.className = 'map-popup__temp';
  temp.textContent = `${Math.round(current.temp)} °C`;

  const description = document.createElement('span');
  description.className = 'map-popup__desc';
  description.textContent = current.description || '';

  wrapper.append(title, temp, description);
  return wrapper;
}

function ensureMarker() {
  const { map, model } = state;
  const coordinates = cityCoordinates(model);
  if (!map || !coordinates) return;

  if (!state.marker) {
    const element = document.createElement('div');
    element.className = 'map-marker';
    element.innerHTML =
      '<span class="map-marker__pulse"></span><span class="map-marker__dot"></span>';

    state.marker = new maplibregl.Marker({ element, anchor: 'center' })
      .setLngLat(coordinates)
      .addTo(map);

    state.popup = new maplibregl.Popup({
      offset: 16,
      closeButton: false,
      closeOnClick: false,
      className: 'weather-popup',
    })
      .setLngLat(coordinates)
      .addTo(map);
  } else {
    state.marker.setLngLat(coordinates);
    state.popup.setLngLat(coordinates);
  }

  state.popup.setDOMContent(buildPopupContent(model));
}

function focusCity({ fly = true } = {}) {
  const coordinates = cityCoordinates(state.model);
  if (!state.map || !coordinates) return;

  const view = PROJECTION_VIEW[state.projection] ?? PROJECTION_VIEW.plan;
  const move = {
    center: coordinates,
    zoom: view.zoom,
    pitch: view.pitch,
    bearing: view.bearing,
  };

  if (fly) {
    state.map.flyTo({ ...move, speed: 1.1, essential: true });
  } else {
    state.map.jumpTo(move);
  }
}

function clearWeatherLayer() {
  const { map } = state;
  if (!map) return;

  for (const id of ['owm-weather', 'rainviewer-radar']) {
    try {
      if (map.getLayer(id)) map.removeLayer(id);
      if (map.getSource(id)) map.removeSource(id);
    } catch {
      // Style pas encore prêt : la couche sera ajoutée après `idle`.
    }
  }
}

async function fetchRadarFrame() {
  const response = await fetch(RAINVIEWER_API, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`RainViewer ${response.status}`);
  }

  const data = await response.json();
  const past = Array.isArray(data?.radar?.past) ? data.radar.past : [];
  const frame = past[past.length - 1];
  if (!data?.host || !frame?.path) {
    throw new Error('RainViewer: réponse incomplète');
  }
  return { host: data.host, path: frame.path, time: frame.time };
}

async function addRadarLayer() {
  const { map } = state;
  if (!map || !state.ready) return;

  if (!state.radarFrame) {
    try {
      state.radarFrame = await fetchRadarFrame();
    } catch (error) {
      console.warn('[map3d] radar indisponible', error);
      return;
    }
  }

  if (state.layer !== 'radar') return;

  try {
    clearWeatherLayer();
    const frame = state.radarFrame;
    map.addSource('rainviewer-radar', {
      type: 'raster',
      tiles: [`${frame.host}${frame.path}/256/{z}/{x}/{y}/${RAINVIEWER_COLOR}/1_1.png`],
      tileSize: 256,
      maxzoom: 12,
      attribution: 'Radar © <a href="https://www.rainviewer.com/">RainViewer</a>',
    });

    const firstSymbol = map.getStyle().layers.find((layer) => layer.type === 'symbol');
    map.addLayer(
      {
        id: 'rainviewer-radar',
        type: 'raster',
        source: 'rainviewer-radar',
        paint: { 'raster-opacity': 0.68, 'raster-fade-duration': 0 },
      },
      firstSymbol?.id,
    );
  } catch (error) {
    console.warn('[map3d] couche radar non ajoutée', error);
  }
}

function startRadarRefresh() {
  if (state.radarTimer) return;
  state.radarTimer = setInterval(() => {
    if (state.layer === 'radar' && state.map) {
      state.radarFrame = null;
      setWeatherLayer('radar');
    }
  }, RADAR_REFRESH_MS);
}

async function setWeatherLayer(layerKey) {
  state.layer = layerKey;

  const { map } = state;
  if (!map || !state.ready) return;

  if (layerKey === 'radar') {
    await addRadarLayer();
    return;
  }

  clearWeatherLayer();
  if (!layerKey) return;

  const template = resolveTileTemplate(layerKey, {
    apiKey: config.apiKey,
    proxyUrl: config.proxyUrl,
  });
  if (!template) return;

  try {
    map.addSource('owm-weather', {
      type: 'raster',
      tiles: [template],
      tileSize: 256,
      maxzoom: 10,
      attribution: 'Weather © OpenWeatherMap',
    });

    const firstSymbol = map.getStyle().layers.find((layer) => layer.type === 'symbol');
    map.addLayer(
      {
        id: 'owm-weather',
        type: 'raster',
        source: 'owm-weather',
        paint: { 'raster-opacity': 0.62, 'raster-fade-duration': 200 },
      },
      firstSymbol?.id,
    );
  } catch (error) {
    console.warn('[map3d] couche météo non ajoutée', error);
  }
}

function setProjection(mode) {
  state.projection = mode === 'globe' ? 'globe' : 'plan';
  syncSegmented(getElements().projectionButtons, 'projection', state.projection);

  if (!state.map || !state.ready) return;
  state.map.setProjection({ type: state.projection === 'globe' ? 'globe' : 'mercator' });
  focusCity({ fly: true });
}

function setBasemap(mode) {
  state.satellite = mode === 'satellite';
  syncSegmented(getElements().basemapButtons, 'basemap', state.satellite ? 'satellite' : 'map');

  if (state.map?.getLayer('satellite-base')) {
    state.map.setLayoutProperty(
      'satellite-base',
      'visibility',
      state.satellite ? 'visible' : 'none',
    );
  }
}

export async function initWeatherMap(model) {
  if (state.map) {
    updateWeatherMap(model);
    return;
  }

  state.model = model;
  const elements = getElements();
  if (!elements.container) return;

  const card = document.getElementById('map3dCard');
  if (card) card.hidden = false;

  const tilesAvailable = hasWeatherTiles(config);

  if (elements.select) {
    for (const option of elements.select.options) {
      if (option.value && option.value !== 'radar') {
        option.disabled = !tilesAvailable;
      }
    }
    elements.select.value = state.layer;
    elements.select.disabled = false;
    elements.select.addEventListener('change', () => setWeatherLayer(elements.select.value));
  }
  if (elements.hint) elements.hint.hidden = tilesAvailable;
  if (elements.recenter) {
    elements.recenter.addEventListener('click', () => focusCity({ fly: true }));
  }

  for (const button of elements.projectionButtons) {
    button.addEventListener('click', () => setProjection(button.dataset.projection));
  }
  for (const button of elements.basemapButtons) {
    button.addEventListener('click', () => setBasemap(button.dataset.basemap));
  }

  syncSegmented(elements.projectionButtons, 'projection', state.projection);
  syncSegmented(elements.basemapButtons, 'basemap', state.satellite ? 'satellite' : 'map');

  if (elements.loader) elements.loader.hidden = false;
  if (elements.error) elements.error.hidden = true;

  try {
    const map = new maplibregl.Map({
      container: elements.container,
      center: cityCoordinates(model) ?? [2.35, 48.85],
      zoom: PROJECTION_VIEW.plan.zoom,
      pitch: PROJECTION_VIEW.plan.pitch,
      bearing: PROJECTION_VIEW.plan.bearing,
      maxPitch: 85,
      minZoom: 1.5,
      maxZoom: 18,
      attributionControl: false,
      antialias: true,
      fadeDuration: 0,
    });
    state.map = map;

    map.addControl(
      new maplibregl.NavigationControl({ visualizePitch: true, showZoom: true, showCompass: true }),
      'top-right',
    );
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 90, unit: 'metric' }), 'bottom-left');
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    map.on('error', (event) => {
      console.warn('[map3d]', event?.error?.message ?? event);
    });

    state.loadTimer = setTimeout(() => {
      if (!state.ready) {
        if (elements.loader) elements.loader.hidden = true;
        if (elements.error) elements.error.hidden = false;
      }
    }, 15000);

    const onMapReady = () => {
      if (state.ready) return;
      state.ready = true;
      clearTimeout(state.loadTimer);
      if (elements.loader) elements.loader.hidden = true;
      if (elements.error) elements.error.hidden = true;
      map.setProjection({ type: state.projection === 'globe' ? 'globe' : 'mercator' });
      ensureMarker();
      focusCity({ fly: false });

      setWeatherLayer(state.layer);
      map.once('idle', () => {
        const layerId = state.layer === 'radar' ? 'rainviewer-radar' : 'owm-weather';
        if (state.layer && !map.getLayer(layerId)) {
          setWeatherLayer(state.layer);
        }
      });
      startRadarRefresh();
    };

    map.once('style.load', onMapReady);
    map.once('load', onMapReady);

    map.setStyle(BASE_STYLE, { transformStyle: patchStyle });
  } catch (error) {
    console.warn('[map3d] initialisation impossible', error);
    if (elements.loader) elements.loader.hidden = true;
    if (elements.error) elements.error.hidden = false;
  }
}

export function updateWeatherMap(model, { fly = true } = {}) {
  if (!model) return;
  state.model = model;
  if (!state.map) return;

  ensureMarker();
  if (state.ready) focusCity({ fly });
}

export function destroyWeatherMap() {
  clearTimeout(state.loadTimer);
  clearInterval(state.radarTimer);
  state.radarTimer = null;
  state.radarFrame = null;
  state.marker?.remove();
  state.popup?.remove();
  state.map?.remove();
  state.map = null;
  state.marker = null;
  state.popup = null;
  state.ready = false;
}
