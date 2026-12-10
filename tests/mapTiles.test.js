import { describe, expect, it } from 'vitest';
import {
  WEATHER_LAYERS,
  WEATHER_LAYER_KEYS,
  hasWeatherTiles,
  resolveTileTemplate,
} from '../src/utils/mapTiles.js';

describe('weather map tile helpers', () => {
  it('exposes the five OpenWeatherMap layers', () => {
    expect(WEATHER_LAYER_KEYS).toEqual(['temp', 'rain', 'clouds', 'wind', 'pressure']);
    expect(Object.keys(WEATHER_LAYERS)).toHaveLength(5);
  });

  it('builds a direct OpenWeatherMap tile template', () => {
    const url = resolveTileTemplate('rain', { apiKey: 'secret-key' });

    expect(url).toContain('/precipitation_new/');
    expect(url).toContain('{z}/{x}/{y}');
    expect(url).toContain('appid=secret-key');
  });

  it('builds a proxy tile template when no client key is available', () => {
    const url = resolveTileTemplate('temp', { proxyUrl: '/api/weather' });

    expect(url).toBe('/api/tiles?layer=temp_new&z={z}&x={x}&y={y}');
    expect(url).not.toContain('appid');
  });

  it('prefers the direct key over the proxy', () => {
    const url = resolveTileTemplate('wind', {
      apiKey: 'abc',
      proxyUrl: '/api/weather',
    });

    expect(url).toContain('tile.openweathermap.org');
    expect(url).not.toContain('/api/tiles');
  });

  it('returns null for an unknown layer or missing configuration', () => {
    expect(resolveTileTemplate('unknown', { apiKey: 'abc' })).toBeNull();
    expect(resolveTileTemplate('temp', {})).toBeNull();
  });

  it('detects whether tiles can be displayed', () => {
    expect(hasWeatherTiles({ apiKey: 'abc' })).toBe(true);
    expect(hasWeatherTiles({ proxyUrl: '/api/weather' })).toBe(true);
    expect(hasWeatherTiles({})).toBe(false);
  });
});
