import { describe, expect, it } from 'vitest';
import {
  cityIsoString,
  formatCityClock,
  getCityParts,
  localDateKey,
} from '../src/utils/datetime.js';

describe('datetime helpers', () => {
  it('shifts a UNIX timestamp by the city timezone offset', () => {
    expect(getCityParts(0, 7200)).toMatchObject({
      year: 1970,
      month: 1,
      day: 1,
      hour: 2,
      minute: 0,
    });
  });

  it('handles negative timezone offsets', () => {
    // 2021-07-01T00:00:00Z with a -4h offset -> previous day, 20:00 local
    expect(getCityParts(1625097600, -14400)).toMatchObject({
      year: 2021,
      month: 6,
      day: 30,
      hour: 20,
    });
  });

  it('builds a stable local date key', () => {
    expect(localDateKey(0, 7200)).toBe('1970-01-01');
  });

  it('serializes the local wall time without timezone suffix', () => {
    expect(cityIsoString(0, 7200)).toBe('1970-01-01T02:00:00');
  });

  it('formats a local clock', () => {
    expect(formatCityClock(0, 7200, 'en')).toBe('02:00');
  });

  it('returns a dash when the timestamp is missing', () => {
    expect(formatCityClock(null, 0, 'fr')).toBe('—');
  });
});
