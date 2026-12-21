import { describe, it, expect } from 'vitest';
import { emptyToUndefined, raceResult, season } from '../../src/lib/schema-helpers';

it('treats what the panel saves for an empty field as missing', () => {
  expect(emptyToUndefined('')).toBeUndefined();
  expect(emptyToUndefined(null)).toBeUndefined();
  expect(emptyToUndefined('   ')).toBeUndefined();
});

it('keeps real values, including falsy ones', () => {
  expect(emptyToUndefined(0)).toBe(0);
  expect(emptyToUndefined(false)).toBe(false);
  expect(emptyToUndefined('x')).toBe('x');
});

describe('raceResult', () => {
  it('reads a position from the dropdown, saved as text or as a number', () => {
    expect(raceResult.parse('3')).toEqual({ position: 3, dnf: false });
    expect(raceResult.parse(12)).toEqual({ position: 12, dnf: false });
  });

  it('reads a retirement', () => {
    expect(raceResult.parse('DNF')).toEqual({ position: undefined, dnf: true });
    expect(raceResult.parse('dnf')).toEqual({ position: undefined, dnf: true });
  });

  it('refuses a missing or empty result with a message in Italian', () => {
    for (const missing of [undefined, null, '', '  ']) {
      const result = raceResult.safeParse(missing);
      expect(result.success, String(missing)).toBe(false);
      expect(result.error?.issues[0].message).toBe('Scegli il risultato: una posizione oppure Ritirato (DNF)');
    }
  });

  it('refuses anything that is not a position from 1 to 99 or DNF', () => {
    for (const wrong of ['0', '100', '2.5', 'P3', 'ritirato', -1, true]) {
      expect(raceResult.safeParse(wrong).success, String(wrong)).toBe(false);
    }
  });
});

describe('season', () => {
  it('is written in capitals whatever was typed', () => {
    expect(season.parse(' s14 ')).toBe('S14');
    expect(season.parse('S13')).toBe('S13');
  });
});
