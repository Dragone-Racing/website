import { it, expect } from 'vitest';
import { loc, t, ui, formatMonth, seasonLabel, plural } from '../../src/i18n/ui';

it('loc falls back to Italian when English is missing or empty', () => {
  expect(loc({ it: 'Pilota', en: 'Driver' }, 'en')).toBe('Driver');
  expect(loc({ it: 'Pilota' }, 'en')).toBe('Pilota');
  expect(loc({ it: 'Pilota', en: '' }, 'en')).toBe('Pilota');
  expect(loc({ it: 'Pilota', en: null }, 'en')).toBe('Pilota');
  expect(loc({ it: 'Pilota', en: 'Driver' }, 'it')).toBe('Pilota');
});

it('t interpolates and translates', () => {
  expect(t('it', 'results.live', { year: 2026 })).toBe('Live timing · stagione 2026');
  expect(t('en', 'results.live', { year: 2026 })).toBe('Live timing · season 2026');
  expect(t('en', 'nav.about')).toBe('About us');
});

it('both languages have the same keys and no empty strings', () => {
  expect(Object.keys(ui.en).sort()).toEqual(Object.keys(ui.it).sort());
  for (const lang of ['it', 'en'] as const) {
    for (const v of Object.values(ui[lang])) expect(v.length).toBeGreaterThan(0);
  }
});

it('formats month and season', () => {
  expect(formatMonth(new Date('2026-06-20'))).toBe('06.2026');
  expect(seasonLabel('S11', 'it')).toBe('Stagione 11');
  expect(seasonLabel('S11', 'en')).toBe('Season 11');
  expect(seasonLabel('Speciale', 'it')).toBe('Speciale');
});

it('pluralizes counts', () => {
  expect(plural(1, 'it', 'win')).toBe('1 vittoria');
  expect(plural(2, 'it', 'win')).toBe('2 vittorie');
  expect(plural(11, 'en', 'podium')).toBe('11 podiums');
  expect(plural(1, 'en', 'title')).toBe('1 title');
});
