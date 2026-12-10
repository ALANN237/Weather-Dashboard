import { describe, expect, it } from 'vitest';
import {
  aggregateDaily,
  filterPointsByRange,
  summarizeTrend,
  transformCurrent,
  transformForecast,
} from '../src/utils/transform.js';

const currentRaw = {
  name: 'Paris',
  id: 2988507,
  coord: { lat: 48.85, lon: 2.35 },
  sys: { country: 'FR', sunrise: 1625260000, sunset: 1625312000 },
  main: { temp: 18.54, feels_like: 17.9, temp_min: 17, temp_max: 20, humidity: 72, pressure: 1012 },
  wind: { speed: 4.1, deg: 220 },
  weather: [{ main: 'Clear', description: 'ciel dégagé', icon: '01d' }],
  clouds: { all: 0 },
  visibility: 10000,
  dt: 1625247600,
  timezone: 7200,
};

const forecastRaw = {
  city: { name: 'Paris', country: 'FR', timezone: 7200 },
  list: [
    {
      dt: 1625247600,
      main: { temp: 18.54, temp_min: 18, temp_max: 19 },
      weather: [{ description: 'ciel dégagé', icon: '01d' }],
      pop: 0.2,
    },
    {
      dt: 1625258400,
      main: { temp: 20.06, temp_min: 19, temp_max: 21 },
      weather: [{ description: 'nuages épars', icon: '03d' }],
      pop: 0.5,
    },
    {
      dt: 1625269200,
      main: { temp: 22.4, temp_min: 21, temp_max: 23 },
      weather: [{ description: 'pluie légère', icon: '10d' }],
      pop: 0.8,
    },
  ],
};

describe('transformCurrent', () => {
  it('maps the OpenWeatherMap current payload to the client model', () => {
    const { city, current } = transformCurrent(currentRaw);

    expect(city).toMatchObject({ name: 'Paris', country: 'FR', timezone: 7200 });
    expect(city.coordinates).toEqual({ lat: 48.85, lon: 2.35 });
    expect(current.temp).toBe(18.5);
    expect(current.wind_kmh).toBe(15);
    expect(current.visibility_km).toBe(10);
    expect(current.humidity).toBe(72);
    expect(current.pressure).toBe(1012);
    expect(current.description).toBe('Ciel dégagé');
    expect(current.icon).toBe('01d');
    expect(current.datetime).toBe('2021-07-02T19:40:00');
  });

  it('throws on an invalid payload', () => {
    expect(() => transformCurrent(null)).toThrow(TypeError);
    expect(() => transformCurrent({ main: {} })).toThrow(TypeError);
  });
});

describe('transformForecast', () => {
  it('maps forecast points and keeps the city timezone', () => {
    const { city, points } = transformForecast(forecastRaw);

    expect(city).toMatchObject({ name: 'Paris', country: 'FR', timezone: 7200 });
    expect(points).toHaveLength(3);
    expect(points[0]).toMatchObject({ temp: 18.5, timezone: 7200, icon: '01d', pop: 20 });
    expect(points[1].temp).toBe(20.1);
    expect(points[2].pop).toBe(80);
  });

  it('returns an empty series for an empty payload', () => {
    expect(transformForecast({}).points).toEqual([]);
  });
});

describe('filterPointsByRange', () => {
  const points = [0, 3, 6, 9, 12].map((hours) => ({ dt: hours * 3600, temp: hours }));

  it('keeps points within the requested window', () => {
    const filtered = filterPointsByRange(points, 6);
    expect(filtered.map((point) => point.temp)).toEqual([0, 3, 6]);
  });

  it('keeps the full series for 5 days', () => {
    expect(filterPointsByRange(points, 120)).toHaveLength(5);
  });

  it('handles an empty series', () => {
    expect(filterPointsByRange([], 24)).toEqual([]);
  });
});

describe('summarizeTrend', () => {
  it('detects a rising trend', () => {
    const summary = summarizeTrend([{ temp: 10 }, { temp: 15 }, { temp: 20 }]);
    expect(summary).toMatchObject({ min: 10, max: 20, delta: 10, direction: 'rising' });
  });

  it('detects a falling trend', () => {
    expect(summarizeTrend([{ temp: 20 }, { temp: 12 }]).direction).toBe('falling');
  });

  it('detects a stable trend', () => {
    expect(summarizeTrend([{ temp: 15 }, { temp: 15.5 }]).direction).toBe('stable');
  });

  it('handles an empty series', () => {
    expect(summarizeTrend([]).direction).toBe('stable');
  });
});

describe('aggregateDaily', () => {
  it('groups 3h points into daily min/max/average', () => {
    const points = [
      { dt: 0, timezone: 0, temp: 10, icon: '01d', description: 'ciel dégagé', pop: 10 },
      { dt: 3600, timezone: 0, temp: 14, icon: '01d', description: 'ciel dégagé', pop: 30 },
      { dt: 86400, timezone: 0, temp: 5, icon: '10d', description: 'pluie', pop: 90 },
    ];

    const days = aggregateDaily(points);

    expect(days).toHaveLength(2);
    expect(days[0]).toMatchObject({
      dateKey: '1970-01-01',
      tempMin: 10,
      tempMax: 14,
      tempAvg: 12,
      icon: '01d',
      pop: 30,
    });
    expect(days[1]).toMatchObject({ dateKey: '1970-01-02', tempMin: 5, tempMax: 5, pop: 90 });
  });
});
