import { describe, expect, it } from 'vitest';
import { mToKm, msToKmh, round1 } from '../src/utils/units.js';

describe('unit conversions', () => {
  it('converts m/s to km/h', () => {
    expect(msToKmh(4.1)).toBeCloseTo(14.76, 2);
    expect(msToKmh(0)).toBe(0);
  });

  it('converts metres to kilometres with one decimal', () => {
    expect(mToKm(10000)).toBe(10);
    expect(mToKm(1234)).toBe(1.2);
    expect(mToKm(0)).toBe(0);
  });

  it('rounds to one decimal place', () => {
    expect(round1(18.54)).toBe(18.5);
    expect(round1(20.06)).toBe(20.1);
  });

  it('falls back to 0 on invalid input', () => {
    expect(msToKmh(undefined)).toBe(0);
    expect(mToKm('nope')).toBe(0);
    expect(round1(Number.NaN)).toBe(0);
  });
});
