import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { emptyToUndefined } from './lib/schema-helpers';
import { isReelVideoPath, youtubeId } from './lib/url';

// References between files (race -> drivers, race -> championship) are plain
// strings resolved in src/lib/races.ts: a missing reference must fail the build.

const opt = <T extends z.ZodType>(schema: T) => z.preprocess(emptyToUndefined, schema.optional());

const localized = z.object({ it: z.string().min(1), en: opt(z.string()) });
const refList = z.preprocess(emptyToUndefined, z.array(z.string().min(1)).default([]));
const flag = (fallback: boolean) => z.preprocess(emptyToUndefined, z.boolean().default(fallback));
const carClass = z.enum(['LMGT3', 'LMP2', 'Hypercar']);
const folder = (name: string) => glob({ pattern: '*.yaml', base: `./src/content/${name}` });

const campionati = defineCollection({
  loader: folder('campionati'),
  schema: z.object({
    nome: localized,
    filtro: z.enum(['wec', 'elms', 'speciali']),
  }),
});

const piloti = defineCollection({
  loader: folder('piloti'),
  schema: ({ image }) =>
    z.object({
      nome: z.string().min(1),
      cognome: z.string().min(1),
      ruolo: localized,
      categorie: z.array(z.enum(['Hypercar', 'LMP2', 'GT3'])).min(1),
      ritratto: image(),
      ordine: z.number().int(),
      attivo: flag(true),
    }),
});

const gare = defineCollection({
  loader: folder('gare'),
  schema: z
    .object({
      nome: z.string().min(1),
      data: z.coerce.date(),
      campionato: opt(z.string()),
      stagione: opt(z.string()),
      classe: carClass,
      numero: opt(z.string().regex(/^#\d+/, 'Il numero inizia con # e le cifre, es. #305 Platinum')),
      vettura: opt(z.string()),
      posizione: opt(z.number().int().min(1).max(99)),
      ritirato: flag(false),
      piloti: refList,
    })
    .refine((d) => (d.posizione !== undefined) !== d.ritirato, {
      message: 'Indica la posizione oppure "Ritirato", non entrambi e non nessuno dei due',
    }),
});

const titoli = defineCollection({
  loader: folder('titoli'),
  schema: z.object({
    campionato: z.string().min(1),
    stagione: z.string().min(1),
    categoria: localized,
    vettura: opt(z.string()),
    piloti: refList,
    data: z.coerce.date(),
  }),
});

const partner = defineCollection({
  loader: folder('partner'),
  schema: ({ image }) =>
    z.object({
      nome: z.string().min(1),
      link: opt(z.url()),
      logo: image(),
      ordine: z.number().int(),
    }),
});

const galleria = defineCollection({
  loader: folder('galleria'),
  schema: ({ image }) =>
    z
      .object({
        foto: z
          .array(z.object({ immagine: image(), didascalia: z.string().min(1), alt: localized }))
          .length(6, 'La galleria ha esattamente 6 foto'),
        reel_youtube: opt(
          z.string().refine((url) => youtubeId(url) !== undefined, 'Link YouTube non riconosciuto'),
        ),
        reel_video: opt(z.string().refine(isReelVideoPath, 'Il reel deve essere un video MP4 o WebM caricato nel pannello')),
      })
      .refine((d) => !(d.reel_youtube && d.reel_video), {
        message: 'Compila solo uno dei due campi del reel',
      }),
});

const impostazioni = defineCollection({
  loader: folder('impostazioni'),
  schema: ({ image }) => {
    const photo = z.object({ immagine: image(), didascalia: z.string().min(1), alt: localized });
    return z.object({
      slogan: localized,
      chi_siamo: z.object({
        titolo: localized,
        titolo_evidenza: localized,
        intro: localized,
        paragrafi: z.array(localized).min(1),
      }),
      email: z.email(),
      instagram: z.url(),
      foto_apertura: z.array(photo).length(3, "L'apertura ha esattamente 3 foto"),
      foto_chi_siamo: photo,
      foto_unisciti: z.object({ immagine: image() }),
      posto_libero: flag(true),
    });
  },
});

export const collections = { campionati, piloti, gare, titoli, partner, galleria, impostazioni };
