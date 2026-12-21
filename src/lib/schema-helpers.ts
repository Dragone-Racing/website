import { z } from 'astro/zod';
import { youtubeId } from './url';

/** The panel saves an emptied field as "" or null: both mean "not filled in". */
export function emptyToUndefined(v: unknown): unknown {
  if (v === null) return undefined;
  if (typeof v === 'string' && v.trim() === '') return undefined;
  return v;
}

/** An optional field: what the panel saves for an emptied field counts as missing. */
export const optional = <T extends z.ZodType>(schema: T) => z.preprocess(emptyToUndefined, schema.optional());

// The rules below have a twin "pattern" in .pages.yml, so the panel refuses what the build
// would refuse (tests/unit/pages-config.test.ts checks that the two agree).

export const carNumber = z.string().regex(/^#\d+/, 'Il numero inizia con # e le cifre, es. #305 Platinum');

export const webAddress = z
  .string()
  .regex(/^https?:\/\/[^\s/?#]+\.[^\s/?#]+([/?#]\S*)?$/, "Scrivi l'indirizzo completo, es. https://www.mylmu.app/");

export const instagramProfile = z
  .string()
  .regex(
    /^https?:\/\/(www\.)?instagram\.com\/[A-Za-z0-9_.]+\/?(\?\S*)?$/,
    "Scrivi l'indirizzo del profilo, es. https://www.instagram.com/dragoneracing/",
  );

export const teamEmail = z.string().regex(/^[^\s@:]+@[^\s@]+\.[^\s@]+$/, 'Scrivi un indirizzo email valido, es. info@dominio.it');

export const youtubeLink = z
  .string()
  .refine((url) => youtubeId(url) !== undefined, 'Link YouTube non riconosciuto, es. https://youtu.be/...');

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
