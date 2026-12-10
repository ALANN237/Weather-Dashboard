import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '../src/config.js';
import {
  clearCache,
  getWeatherByCity,
  getWeatherByCoords,
} from '../src/api/openMeteoService.js';

const geoRaw = {
  results: [
    {
      id: 2988507,
      name: 'Paris',
      country_code: 'FR',
      latitude: 48.85,
      longitude: 2.35,
      timezone: 'Europe/Paris',
    },
  ],
};

const weatherRaw = {
  latitude: 48.85,
  longitude: 2.35,
  timezone: 'Europe/Paris',
  utc_offset_seconds: 7200,
  current: {
    time: '2026-12-10T12:00',
    temperature_2m: 12.3,
    relative_humidity_2m: 70,
    apparent_temperature: 11.4,
    is_day: 1,
    precipitation: 0,
    weather_code: 0,
    cloud_cover: 20,
    pressure_msl: 1010,
    wind_speed_10m: 15,
    wind_direction_10m: 200,
  },
  hourly: {
    time: [
      '2026-12-10T12:00',
      '2026-12-10T13:00',
      '2026-12-10T15:00',
      '2026-12-10T18:00',
      '2026-12-10T21:00',
    ],
    temperature_2m: [12, 13, 14, 15, 16],
    weather_code: [0, 1, 2, 3, 61],
    precipitation_probability: [0, 10, 20, 30, 40],
    visibility: [10000, 10000, 9000, 8000, 7000],
    is_day: [1, 1, 1, 0, 0],
  },
  daily: {
    time: ['2026-12-10'],
    temperature_2m_max: [15],
    temperature_2m_min: [8],
    sunrise: ['2026-12-10T08:30'],
    sunset: ['2026-12-10T17:00'],
    weather_code: [0],
  },
};

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

function successHandler(url) {
  const value = String(url);
  return Promise.resolve(
    jsonResponse(value.includes('geocoding-api.open-meteo.com') ? geoRaw : weatherRaw),
  );
}

function mockFetch(handler) {
  const fetchMock = vi.fn(handler);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => {
  sessionStorage.clear();
  clearCache();
  config.cacheTtlMs = 0;
  config.requestTimeoutMs = 10000;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Open-Meteo getWeatherByCity', () => {
  it('geocodes the city then transforms current weather and 3-hourly forecast', async () => {
    const fetchMock = mockFetch(successHandler);

    const result = await getWeatherByCity('Paris');

    expect(fetchMock).toHaveBeenCalledTimes(2);

    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(urls.some((url) => url.includes('geocoding-api.open-meteo.com'))).toBe(true);
    expect(urls.some((url) => url.includes('name=Paris'))).toBe(true);
    expect(urls.some((url) => url.includes('wind_speed_unit=kmh'))).toBe(true);
    expect(urls.some((url) => url.includes('timezone=auto'))).toBe(true);

    expect(result.current.city.name).toBe('Paris');
    expect(result.current.city.country).toBe('FR');
    expect(result.current.city.timezone).toBe(7200);
    expect(result.current.city.coordinates).toEqual({ lat: 48.85, lon: 2.35 });

    expect(result.current.current.temp).toBe(12.3);
    expect(result.current.current.feelsLike).toBe(11.4);
    expect(result.current.current.wind_kmh).toBe(15);
    expect(result.current.current.visibility_km).toBe(10);
    expect(result.current.current.description).toBe('Ciel dégagé');
    expect(result.current.current.icon).toBe('01d');

    const expectedSunrise = Date.parse('2026-12-10T08:30Z') / 1000 - 7200;
    expect(result.current.current.sunrise).toBe(expectedSunrise);

    expect(result.forecast.points).toHaveLength(4);
    expect(result.forecast.points[0].dt).toBe(Date.parse('2026-12-10T12:00Z') / 1000 - 7200);
    expect(result.forecast.points[0].temp).toBe(12);
    expect(result.forecast.points[1].icon).toBe('02d');
    expect(result.forecast.points[2].icon).toBe('04n');
  });

  it('throws CITY_NOT_FOUND when the geocoder returns nothing', async () => {
    mockFetch(() => Promise.resolve(jsonResponse({ results: [] })));

    await expect(getWeatherByCity('Atlantis')).rejects.toMatchObject({ code: 'CITY_NOT_FOUND' });
  });

  it('maps HTTP 429 to RATE_LIMITED', async () => {
    mockFetch(() => Promise.resolve(jsonResponse({}, 429)));

    await expect(getWeatherByCity('Paris')).rejects.toMatchObject({ code: 'RATE_LIMITED' });
  });

  it('maps network failures to NETWORK', async () => {
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));

    await expect(getWeatherByCity('Paris')).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('caches the transformed result for the configured TTL', async () => {
    config.cacheTtlMs = 60000;
    const fetchMock = mockFetch(successHandler);

    await getWeatherByCity('Paris');
    await getWeatherByCity('Paris');

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('Open-Meteo getWeatherByCoords', () => {
  it('skips geocoding and derives a city label from the timezone', async () => {
    const fetchMock = mockFetch(successHandler);

    const result = await getWeatherByCoords(48.85, 2.35);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).not.toContain('geocoding-api');
    expect(result.current.city.name).toBe('Paris');
    expect(result.current.city.country).toBe('');
  });

  it('rejects invalid coordinates', async () => {
    const fetchMock = mockFetch(successHandler);

    await expect(getWeatherByCoords('x', 'y')).rejects.toMatchObject({ code: 'GENERIC' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
