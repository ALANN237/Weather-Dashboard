import './styles/main.css';
import { config } from './config.js';
import { applyTranslations, getLang, setLang, t } from './i18n.js';
import * as openWeather from './api/weatherService.js';
import * as openMeteo from './api/openMeteoService.js';
import { filterPointsByRange } from './utils/transform.js';
import { renderChart } from './ui/chart.js';
import { addRecentCity, clearRecentCities, getRecentCities } from './ui/history.js';
import { renderCurrent } from './ui/render.js';
import { applyTheme, getTheme, toggleTheme, updateThemeButton } from './ui/theme.js';

const weatherApi = config.provider === 'open-meteo' ? openMeteo : openWeather;

const els = {
  form: document.getElementById('searchForm'),
  input: document.getElementById('cityInput'),
  searchBtn: document.getElementById('searchBtn'),
  geoBtn: document.getElementById('geoBtn'),
  langBtn: document.getElementById('langBtn'),
  themeBtn: document.getElementById('themeBtn'),
  loader: document.getElementById('loader'),
  errorState: document.getElementById('errorState'),
  errorMessage: document.getElementById('errorMessage'),
  retryBtn: document.getElementById('retryBtn'),
  weatherSection: document.getElementById('weatherSection'),
  chartCanvas: document.getElementById('forecastChart'),
  chartSummary: document.getElementById('chartSummary'),
  historySection: document.getElementById('historySection'),
  historyList: document.getElementById('historyList'),
  datalist: document.getElementById('recentCities'),
  clearHistoryBtn: document.getElementById('clearHistoryBtn'),
  formError: document.getElementById('formError'),
  statusMessage: document.getElementById('statusMessage'),
};

const state = {
  current: null,
  forecast: null,
  rangeHours: 24,
  lastQuery: null,
  requestId: 0,
  controller: null,
};

const CITY_PATTERN = /^[\p{L}\p{M}\s'’.-]{1,80}$/u;
const LANG_KEY = 'wd:lang';
const LAST_CITY_KEY = 'wd:lastCity';

const ERROR_KEYS = {
  CITY_NOT_FOUND: 'error.cityNotFound',
  NETWORK: 'error.network',
  UNAUTHORIZED: 'error.unauthorized',
  RATE_LIMITED: 'error.rateLimited',
  TIMEOUT: 'error.timeout',
  SERVER: 'error.server',
  GENERIC: 'error.generic',
  MISSING_KEY: 'error.missingKey',
  GEO_DENIED: 'error.geoDenied',
  GEO_UNAVAILABLE: 'error.geoUnavailable',
};

let statusTimer = null;
let mapModule = null;
let mapInitPending = false;

function errorMessageFor(code) {
  return t(ERROR_KEYS[code] ?? 'error.generic');
}

function detectLang() {
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === 'fr' || stored === 'en') return stored;
  } catch {
    // ignore
  }
  return (navigator.language || 'fr').toLowerCase().startsWith('en') ? 'en' : 'fr';
}

function updateLanguageButton() {
  if (!els.langBtn) return;
  els.langBtn.textContent = getLang() === 'fr' ? 'EN' : 'FR';
  els.langBtn.setAttribute('aria-label', t('lang.switch'));
  els.langBtn.title = t('lang.switch');
}

function updateProviderFooter() {
  const label = document.getElementById('dataSource');
  const link = document.getElementById('dataSourceLink');
  if (!label || !link) return;

  const keyless = config.provider === 'open-meteo';
  label.dataset.i18n = keyless ? 'footer.dataOpenMeteo' : 'footer.dataOpenWeatherMap';
  label.textContent = t(label.dataset.i18n);
  link.textContent = keyless ? 'open-meteo.com' : 'openweathermap.org';
  link.href = keyless ? 'https://open-meteo.com/' : 'https://openweathermap.org/';
}

function setLanguage(lang, { rerender = true } = {}) {
  setLang(lang);
  try {
    localStorage.setItem(LANG_KEY, getLang());
  } catch {
    // ignore
  }
  applyTranslations();
  updateProviderFooter();
  updateLanguageButton();
  updateThemeButton();
  if (rerender) rerenderDynamic();
}

function rerenderDynamic() {
  if (state.current) renderCurrent(state.current);
  if (state.forecast) updateChart();
  renderHistory();
  if (state.current && mapModule) {
    mapModule.updateWeatherMap(state.current, { fly: false });
  }

  if (els.errorState && !els.errorState.hidden) {
    const code = els.errorState.dataset.code;
    if (code) els.errorMessage.textContent = errorMessageFor(code);
  }
}

function setStatus(message) {
  if (!els.statusMessage) return;
  els.statusMessage.textContent = message;
  if (statusTimer) clearTimeout(statusTimer);
  if (message) {
    statusTimer = setTimeout(() => {
      els.statusMessage.textContent = '';
    }, 4000);
  }
}

function showFormError(message) {
  if (!els.formError) return;
  els.formError.textContent = message;
  els.formError.hidden = false;
}

function clearFormError() {
  if (!els.formError) return;
  els.formError.hidden = true;
  els.formError.textContent = '';
}

function showError(code, { retryable = true } = {}) {
  if (!els.errorState) return;
  els.errorState.dataset.code = code;
  els.errorMessage.textContent = errorMessageFor(code);
  els.errorState.hidden = false;
  if (els.retryBtn) els.retryBtn.hidden = !retryable;
  if (code === 'CITY_NOT_FOUND') {
    els.input.focus();
    els.input.select();
  }
}

function hideError() {
  if (!els.errorState) return;
  els.errorState.hidden = true;
  delete els.errorState.dataset.code;
}

function setLoading(loading) {
  if (els.loader) els.loader.hidden = !loading;
  if (els.searchBtn) els.searchBtn.disabled = loading;
  if (els.geoBtn) els.geoBtn.disabled = loading;
  if (els.input) els.input.setAttribute('aria-busy', String(loading));
}

function validateCity(rawValue) {
  const value = String(rawValue ?? '').trim().replace(/\s+/g, ' ');
  if (!value) return { error: t('search.empty') };
  if (!CITY_PATTERN.test(value)) return { error: t('search.invalid') };
  return { value };
}

function saveLastCity(city) {
  try {
    localStorage.setItem(LAST_CITY_KEY, city);
  } catch {
    // ignore
  }
}

function renderHistory() {
  const cities = getRecentCities();

  if (els.datalist) {
    els.datalist.replaceChildren(
      ...cities.map((city) => {
        const option = document.createElement('option');
        option.value = city;
        return option;
      }),
    );
  }

  if (els.historySection) els.historySection.hidden = cities.length === 0;

  if (els.historyList) {
    els.historyList.replaceChildren(
      ...cities.map((city) => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'history__chip';
        button.dataset.city = city;
        button.textContent = city;
        item.append(button);
        return item;
      }),
    );
  }
}

function updateChart() {
  if (!state.forecast || !els.chartCanvas) return;

  const points = filterPointsByRange(state.forecast.points, state.rangeHours);
  const withDate = state.rangeHours >= 120;
  const summary = renderChart(els.chartCanvas, points, { withDate });

  if (els.chartSummary) els.chartSummary.textContent = summary;
  els.chartCanvas.setAttribute('aria-label', `${t('forecast.aria')}. ${summary}`);
}

function hasMapCoordinates() {
  const coords = state.current?.city?.coordinates;
  return Boolean(coords && coords.lat != null && coords.lon != null);
}

async function syncMap3D({ fly = true } = {}) {
  if (!hasMapCoordinates()) return;

  if (mapModule) {
    mapModule.updateWeatherMap(state.current, { fly });
    return;
  }

  if (mapInitPending) return;
  mapInitPending = true;

  try {
    mapModule = await import('./ui/map3d.js');
    await mapModule.initWeatherMap(state.current);
    if (state.current) {
      mapModule.updateWeatherMap(state.current, { fly: false });
    }
  } catch (error) {
    mapModule = null;
    console.warn('[weather] La vue 3D est indisponible.', error);
  } finally {
    mapInitPending = false;
  }
}

async function load(query) {
  if (!query) return;

  const requestId = ++state.requestId;
  state.controller?.abort();
  const controller = new AbortController();
  state.controller = controller;
  state.lastQuery = query;

  setLoading(true);
  hideError();
  clearFormError();
  setStatus('');

  try {
    const lang = getLang();
    const result = query.city
      ? await weatherApi.getWeatherByCity(query.city, { lang, signal: controller.signal })
      : await weatherApi.getWeatherByCoords(query.lat, query.lon, {
          lang,
          signal: controller.signal,
        });

    if (requestId !== state.requestId) return;

    state.current = result.current;
    state.forecast = result.forecast;

    renderCurrent(state.current);
    updateChart();

    if (state.current.city.name) {
      addRecentCity(state.current.city.name);
      saveLastCity(state.current.city.name);
      els.input.value = state.current.city.name;
    }

    renderHistory();
    syncMap3D();
    setStatus(t('status.updated'));
  } catch (error) {
    if (requestId !== state.requestId) return;
    const code = error?.name === 'WeatherError' ? error.code : 'GENERIC';
    showError(code);
  } finally {
    if (requestId === state.requestId) setLoading(false);
  }
}

function searchCity(rawValue) {
  const { value, error } = validateCity(rawValue);
  if (error) {
    showFormError(error);
    els.input.focus();
    return;
  }
  return load({ city: value });
}

function useGeolocation() {
  if (!navigator.geolocation) {
    showError('GEO_UNAVAILABLE', { retryable: false });
    return;
  }

  setLoading(true);
  hideError();
  clearFormError();
  setStatus('');

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      load({ lat: latitude, lon: longitude });
    },
    (error) => {
      setLoading(false);
      const denied = error?.code === error?.PERMISSION_DENIED;
      showError(denied ? 'GEO_DENIED' : 'GEO_UNAVAILABLE', { retryable: false });
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
  );
}

function setRange(hours, activeButton) {
  if (!Number.isFinite(hours)) return;
  state.rangeHours = hours;

  document.querySelectorAll('.segmented__btn[data-range]').forEach((button) => {
    const active = button === activeButton;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  updateChart();
}

function bindEvents() {
  els.form?.addEventListener('submit', (event) => {
    event.preventDefault();
    searchCity(els.input.value);
  });

  els.input?.addEventListener('input', clearFormError);

  els.geoBtn?.addEventListener('click', useGeolocation);

  els.retryBtn?.addEventListener('click', () => {
    if (state.lastQuery) load(state.lastQuery);
  });

  els.themeBtn?.addEventListener('click', () => {
    toggleTheme();
    if (state.forecast) updateChart();
  });

  els.langBtn?.addEventListener('click', () => {
    setLanguage(getLang() === 'fr' ? 'en' : 'fr');
  });

  document.querySelectorAll('.segmented__btn[data-range]').forEach((button) => {
    button.addEventListener('click', () => setRange(Number(button.dataset.range), button));
  });

  els.historyList?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-city]');
    if (!button) return;
    els.input.value = button.dataset.city;
    clearFormError();
    load({ city: button.dataset.city });
  });

  els.clearHistoryBtn?.addEventListener('click', () => {
    clearRecentCities();
    renderHistory();
  });
}

function restoreLastCity() {
  try {
    const lastCity = localStorage.getItem(LAST_CITY_KEY);
    if (lastCity) els.input.value = lastCity;
  } catch {
    // ignore
  }
}

function init() {
  applyTheme();
  setLanguage(detectLang(), { rerender: false });
  restoreLastCity();
  renderHistory();
  bindEvents();

  if (getTheme() === 'dark') {
    updateThemeButton('dark');
  }
}

init();

export { load, searchCity, setRange, state };
