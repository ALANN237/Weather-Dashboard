import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '../src/config.js';
import {
  clearCache,
  getWeatherByCity,
  getWeatherByCoords,
} from '../src/api/weatherService.js';

const currentRaw = {
  name: 'Paris',
  sys: { country: 'FR' },
  main: { temp: 12.3, humidity: 70, pressure: 1010 },
  wind: { speed: 3 },
  weather: [{ description: 'ciel dégagé', icon: '01d' }],
  visibility: 10000,
  dt: 1700000000,
  timezone: 3600,
};

const forecastRaw = {
  city: { name: 'Paris', country: 'FR', timezone: 3600 },
  list: [
    { dt: 1700000000, main: { temp: 12 }, weather: [{ description: 'ciel dégagé', icon: '01d' }] },
  ],
};

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

function mockFetch(handler) {
  const fetchMock = vi.fn(handler);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function successHandler(url) {
  return Promise.resolve(jsonResponse(String(url).includes('/weather') ? currentRaw : forecastRaw));
}

beforeEach(() => {
  sessionStorage.clear();
  clearCache();
  config.apiKey = 'test-key';
  config.proxyUrl = '';
  config.cacheTtlMs = 0;
  config.requestTimeoutMs = 10000;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getWeatherByCity', () => {
  it('fetches current weather and forecast, then transforms the data', async () => {
    const fetchMock = mockFetch(successHandler);

    const result = await getWeatherByCity('Paris');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.city.name).toBe('Paris');
    expect(result.current.current.wind_kmh).toBe(11);
    expect(result.forecast.points).toHaveLength(1);

    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(urls.every((url) => url.includes('appid=test-key'))).toBe(true);
    expect(urls.every((url) => url.includes('units=metric'))).toBe(true);
    expect(urls.some((url) => url.includes('/weather?'))).toBe(true);
    expect(urls.some((url) => url.includes('/forecast?'))).toBe(true);
  });

  it('uses the proxy URL when configured', async () => {
    config.apiKey = '';
    config.proxyUrl = '/api/weather';
    const fetchMock = mockFetch(successHandler);

    const result = await getWeatherByCity('Paris');

    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(urls.every((url) => url.includes('/api/weather?'))).toBe(true);
    expect(urls.every((url) => url.includes('endpoint='))).toBe(true);
    expect(urls.every((url) => !url.includes('appid='))).toBe(true);
    expect(result.current.city.name).toBe('Paris');
  });

  it('throws MISSING_KEY when neither key nor proxy is configured', async () => {
    config.apiKey = '';
    config.proxyUrl = '';

    await expect(getWeatherByCity('Paris')).rejects.toMatchObject({ code: 'MISSING_KEY' });
  });

  it('maps HTTP 404 to CITY_NOT_FOUND', async () => {
    mockFetch(() => Promise.resolve(jsonResponse({}, 404)));

    await expect(getWeatherByCity('Atlantis')).rejects.toMatchObject({ code: 'CITY_NOT_FOUND' });
  });

  it('maps HTTP 401 to UNAUTHORIZED', async () => {
    mockFetch(() => Promise.resolve(jsonResponse({}, 401)));

    await expect(getWeatherByCity('Paris')).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('maps HTTP 429 to RATE_LIMITED', async () => {
    mockFetch(() => Promise.resolve(jsonResponse({}, 429)));

    await expect(getWeatherByCity('Paris')).rejects.toMatchObject({ code: 'RATE_LIMITED' });
  });

  it('maps network failures to NETWORK', async () => {
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));

    await expect(getWeatherByCity('Paris')).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('maps aborted requests to TIMEOUT', async () => {
    const abortError = Object.assign(new Error('aborted'), { name: 'AbortError' });
    mockFetch(() => Promise.reject(abortError));

    await expect(getWeatherByCity('Paris')).rejects.toMatchObject({ code: 'TIMEOUT' });
  });

  it('caches responses for the configured TTL', async () => {
    config.cacheTtlMs = 60000;
    const fetchMock = mockFetch(successHandler);

    await getWeatherByCity('Paris');
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await getWeatherByCity('Paris');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('getWeatherByCoords', () => {
  it('sends lat/lon instead of a city query', async () => {
    const fetchMock = mockFetch(successHandler);

    await getWeatherByCoords(48.85, 2.35);

    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(urls.every((url) => url.includes('lat=48.85') && url.includes('lon=2.35'))).toBe(true);
    expect(urls.every((url) => !url.includes('q='))).toBe(true);
  });

  it('rejects invalid coordinates', async () => {
    await expect(getWeatherByCoords('x', 'y')).rejects.toMatchObject({ code: 'GENERIC' });
  });
});
