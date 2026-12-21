import { it, expect } from 'vitest';
import { emptyToUndefined } from '../../src/lib/schema-helpers';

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
