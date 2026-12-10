import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/api/weatherService.js', () => {
  class WeatherError extends Error {
    constructor(code, message) {
      super(message);
      this.name = 'WeatherError';
      this.code = code;
    }
  }
  return {
    WeatherError,
    getWeatherByCity: vi.fn(),
    getWeatherByCoords: vi.fn(),
  };
});

vi.mock('../src/ui/chart.js', () => ({
  renderChart: vi.fn(() => 'Tendance stable : de 18 °C à 19 °C sur la période affichée.'),
  redrawChart: vi.fn(() => ''),
  destroyChart: vi.fn(),
}));

vi.mock('../src/ui/map3d.js', () => ({
  initWeatherMap: vi.fn().mockResolvedValue(undefined),
  updateWeatherMap: vi.fn(),
  destroyWeatherMap: vi.fn(),
}));

import { getWeatherByCity, WeatherError } from '../src/api/weatherService.js';
import { renderChart } from '../src/ui/chart.js';
import { initWeatherMap } from '../src/ui/map3d.js';

const location = {
  name: 'Paris',
  country: 'FR',
  timezone: 7200,
  coordinates: { lat: 48.85, lon: 2.35 },
};

const successResult = {
  current: {
    city: location,
    current: {
      temp: 18.5,
      feelsLike: 18,
      humidity: 72,
      pressure: 1012,
      wind_kmh: 15,
      visibility_km: 10,
      description: 'Ciel dégagé',
      icon: '01d',
      dt: 1700000000,
      timezone: 7200,
      sunrise: 1699970000,
      sunset: 1700010000,
    },
  },
  forecast: {
    city: location,
    points: [
      { dt: 1700000000, timezone: 7200, temp: 18, icon: '01d', description: 'Ciel dégagé', pop: 0 },
      { dt: 1700010800, timezone: 7200, temp: 19, icon: '03d', description: 'Nuages', pop: 10 },
    ],
  },
};

function submitCity(value) {
  document.getElementById('cityInput').value = value;
  document
    .getElementById('searchForm')
    .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

beforeAll(async () => {
  vi.stubEnv('VITE_WEATHER_PROVIDER', 'openweathermap');
  localStorage.setItem('wd:lang', 'fr');
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? '';
  document.body.innerHTML = body;
  await import('../src/main.js');
});

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  document.getElementById('weatherSection').hidden = true;
  document.getElementById('errorState').hidden = true;
});

describe('application wiring', () => {
  it('searches a city and renders current weather, chart and history', async () => {
    getWeatherByCity.mockResolvedValueOnce(successResult);

    submitCity('Paris');

    await vi.waitFor(() => {
      expect(document.getElementById('placeName').textContent).toBe('Paris, FR');
    });

    expect(getWeatherByCity).toHaveBeenCalledWith('Paris', expect.objectContaining({ lang: 'fr' }));
    expect(document.getElementById('tempValue').textContent).toBe('19');
    expect(document.getElementById('condition').textContent).toBe('Ciel dégagé');
    expect(document.getElementById('humidity').textContent).toBe('72 %');
    expect(document.getElementById('wind').textContent).toBe('15 km/h');
    expect(document.getElementById('weatherSection').hidden).toBe(false);
    expect(document.getElementById('errorState').hidden).toBe(true);
    expect(renderChart).toHaveBeenCalled();
    expect(document.getElementById('chartSummary').textContent).toContain('Tendance stable');
    await vi.waitFor(() => {
      expect(initWeatherMap).toHaveBeenCalledWith(
        expect.objectContaining({ city: expect.objectContaining({ name: 'Paris' }) }),
      );
    });

    const history = JSON.parse(localStorage.getItem('wd:history'));
    expect(history).toContain('Paris');
  });

  it('keeps the last state and shows a clear message when the city is not found', async () => {
    getWeatherByCity.mockResolvedValueOnce(successResult);
    submitCity('Paris');
    await vi.waitFor(() => {
      expect(document.getElementById('placeName').textContent).toBe('Paris, FR');
    });

    getWeatherByCity.mockRejectedValueOnce(new WeatherError('CITY_NOT_FOUND', 'not found'));
    submitCity('Atlantis');

    await vi.waitFor(() => {
      expect(document.getElementById('errorState').hidden).toBe(false);
    });

    expect(document.getElementById('errorMessage').textContent).toContain('Aucune ville trouvée');
    expect(document.getElementById('weatherSection').hidden).toBe(false);
    expect(document.activeElement).toBe(document.getElementById('cityInput'));
  });

  it('shows a retry button on network errors', async () => {
    getWeatherByCity.mockRejectedValueOnce(new WeatherError('NETWORK', 'offline'));

    submitCity('Paris');

    await vi.waitFor(() => {
      expect(document.getElementById('errorState').hidden).toBe(false);
    });

    expect(document.getElementById('errorMessage').textContent).toContain('Erreur de connexion');
    expect(document.getElementById('retryBtn').hidden).toBe(false);
  });

  it('falls back with a message when geolocation is unavailable', async () => {
    document.getElementById('geoBtn').click();

    await vi.waitFor(() => {
      expect(document.getElementById('errorState').hidden).toBe(false);
    });

    expect(document.getElementById('errorMessage').textContent).toContain('Position indisponible');
    expect(document.getElementById('retryBtn').hidden).toBe(true);
  });
});
