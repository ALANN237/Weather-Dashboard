import { afterEach, describe, expect, it } from 'vitest';
import { getLang, setLang, t } from '../src/i18n.js';

afterEach(() => {
  setLang('fr');
});

describe('i18n', () => {
  it('translates known keys in French', () => {
    setLang('fr');
    expect(getLang()).toBe('fr');
    expect(t('search.button')).toBe('Rechercher');
  });

  it('switches to English', () => {
    setLang('en');
    expect(getLang()).toBe('en');
    expect(t('search.button')).toBe('Search');
  });

  it('interpolates variables', () => {
    setLang('fr');
    const text = t('chart.summary.text', { trend: 'Tendance', min: 10, max: 20 });
    expect(text).toContain('Tendance');
    expect(text).toContain('10');
    expect(text).toContain('20');
  });

  it('falls back to the key for unknown entries and to French for unknown languages', () => {
    setLang('de');
    expect(getLang()).toBe('fr');
    expect(t('unknown.key')).toBe('unknown.key');
  });
});
