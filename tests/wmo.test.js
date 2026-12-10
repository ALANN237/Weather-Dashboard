import { describe, expect, it } from 'vitest';
import { describeWeatherCode, iconForWeatherCode } from '../src/utils/wmo.js';

describe('WMO weather codes', () => {
  it('translates descriptions in French and English', () => {
    expect(describeWeatherCode(0, 'fr')).toBe('Ciel dégagé');
    expect(describeWeatherCode(0, 'en')).toBe('Clear sky');
    expect(describeWeatherCode(65, 'fr')).toBe('Pluie forte');
    expect(describeWeatherCode(95, 'en')).toBe('Thunderstorm');
  });

  it('maps codes to OpenWeatherMap icon families', () => {
    expect(iconForWeatherCode(0, true)).toBe('01d');
    expect(iconForWeatherCode(0, false)).toBe('01n');
    expect(iconForWeatherCode(3, true)).toBe('04d');
    expect(iconForWeatherCode(63, true)).toBe('10d');
    expect(iconForWeatherCode(75, false)).toBe('13n');
    expect(iconForWeatherCode(95, true)).toBe('11d');
  });

  it('falls back gracefully for unknown codes', () => {
    expect(describeWeatherCode(1234, 'fr')).toBe('Conditions inconnues');
    expect(describeWeatherCode(1234, 'en')).toBe('Unknown conditions');
    expect(iconForWeatherCode(1234, true)).toBe('01d');
  });
});
