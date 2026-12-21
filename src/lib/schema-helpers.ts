import { z } from 'astro/zod';

/** The panel saves an emptied field as "" or null: both mean "not filled in". */
export function emptyToUndefined(v: unknown): unknown {
  if (v === null) return undefined;
  if (typeof v === 'string' && v.trim() === '') return undefined;
  return v;
}

/**
 * A race result, from the panel's required "Risultato" dropdown: a position ("3", or 3 if
 * written by hand) or DNF. One field, so a race can be neither unplaced nor placed and retired.
 */
export const raceResult = z
  .preprocess(
    (v) => {
      const value = emptyToUndefined(v);
      if (typeof value === 'number') return String(value);
      return typeof value === 'string' ? value.trim().toUpperCase() : value;
    },
    z
      .string({ error: 'Scegli il risultato: una posizione oppure Ritirato (DNF)' })
      .regex(/^([1-9]\d?|DNF)$/, 'Il risultato è una posizione da 1 a 99 oppure DNF'),
  )
  .transform(
    (v): { position: number; dnf: false } | { position: undefined; dnf: true } =>
      v === 'DNF' ? { position: undefined, dnf: true } : { position: Number(v), dnf: false },
  );

/** A season as shown on the site: "s14" typed in the panel becomes "S14". */
export const season = z.string().trim().toUpperCase();
