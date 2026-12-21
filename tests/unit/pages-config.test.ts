import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { parse } from 'yaml';
import { carNumber, instagramProfile, optional, raceResult, teamEmail, webAddress, youtubeLink } from '../../src/lib/schema-helpers';
import type { z } from 'astro/zod';

interface Field {
  name: string;
  type: string;
  required?: boolean;
  list?: unknown;
  pattern?: string | { regex: string; message?: string };
  fields?: Field[];
  options?: { collection?: string; media?: string; values?: (string | { value: string; label: string })[] };
}
interface Entry {
  name: string;
  type: 'collection' | 'file';
  path: string;
  fields: Field[];
}
interface Media {
  name: string;
  input: string;
  output: string;
}
interface Config {
  media: Media[];
  content: Entry[];
}

const root = process.cwd();

function readConfig(): Config {
  const file = join(root, '.pages.yml');
  if (!existsSync(file)) throw new Error('.pages.yml non trovato');
  return parse(readFileSync(file, 'utf8')) as Config;
}

function yamlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return yamlFiles(full);
    return /\.ya?ml$/.test(name) ? [relative(root, full)] : [];
  });
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Date);

/** Keys present in the data but not declared as fields: saving from the panel would drop them. */
function undeclared(value: Record<string, unknown>, fields: Field[], at = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = at ? `${at}.${key}` : key;
    const field = fields.find((f) => f.name === key);
    if (!field) return [path];
    const items = Array.isArray(child) ? child : [child];
    return items.flatMap((item, i) => {
      if (!isPlainObject(item)) return [];
      const where = Array.isArray(child) ? `${path}[${i}]` : path;
      if (field.type !== 'object') return [`${where} (oggetto in un campo ${field.type})`];
      return undeclared(item, field.fields ?? [], where);
    });
  });
}

function allFields(fields: Field[]): Field[] {
  return fields.flatMap((f) => [f, ...allFields(f.fields ?? [])]);
}

describe('key coverage check', () => {
  it('reports keys missing from the fields, nested ones included', () => {
    const fields: Field[] = [
      { name: 'a', type: 'string' },
      { name: 'b', type: 'object', fields: [{ name: 'c', type: 'string' }] },
    ];
    expect(undeclared({ a: 'x', b: [{ c: 'y', d: 'z' }], e: 1 }, fields)).toEqual(['b[0].d', 'e']);
  });
});

/**
 * Content paths that do not match their entry: a missing file, or a file where a folder belongs.
 * A missing collection folder is fine: deleting its last entry leaves no folder in Git, and the panel recreates it.
 */
function pathProblems(entries: Entry[], base: string): string[] {
  return entries.flatMap((entry) => {
    const full = join(base, entry.path);
    if (!existsSync(full)) return entry.type === 'collection' ? [] : [`${entry.path} non esiste`];
    return statSync(full).isDirectory() === (entry.type === 'collection') ? [] : [`${entry.path} è del tipo sbagliato`];
  });
}

describe('content path check', () => {
  it('accepts a collection whose last entry was deleted from the panel (Git drops the empty folder)', () => {
    const base = mkdtempSync(join(tmpdir(), 'pages-'));
    mkdirSync(join(base, 'src/content/gare'), { recursive: true });
    writeFileSync(join(base, 'src/content/sito.yaml'), '');
    const entries: Entry[] = [
      { name: 'gare', type: 'collection', path: 'src/content/gare', fields: [] },
      { name: 'partner', type: 'collection', path: 'src/content/partner', fields: [] },
      { name: 'sito', type: 'file', path: 'src/content/sito.yaml', fields: [] },
      { name: 'manca', type: 'file', path: 'src/content/manca.yaml', fields: [] },
    ];
    try {
      expect(pathProblems(entries, base)).toEqual(['src/content/manca.yaml non esiste']);
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  });
});

describe('.pages.yml', () => {
  it('every group holding a required field is required itself (the panel checks inner fields only once a group has content)', () => {
    const optionalGroups = (fields: Field[], at: string): string[] =>
      fields.flatMap((f) => {
        const path = `${at}.${f.name}`;
        const own = f.type === 'object' && !f.list && !f.required && (f.fields ?? []).some((c) => c.required) ? [path] : [];
        return [...own, ...optionalGroups(f.fields ?? [], path)];
      });
    expect(readConfig().content.flatMap((e) => optionalGroups(e.fields, e.name))).toEqual([]);
  });

  it('a race cannot be saved without a result, and every choice of the dropdown is a valid result', () => {
    const fields = readConfig().content.find((e) => e.name === 'gare')?.fields ?? [];
    const field = fields.find((f) => f.name === 'risultato');
    expect(field).toMatchObject({ type: 'select', required: true });
    const values = (field?.options?.values ?? []).map((v) => (typeof v === 'string' ? v : v.value));
    expect(values).toEqual([...Array.from({ length: 60 }, (_, i) => String(i + 1)), 'DNF']);
    for (const value of values) expect(raceResult.safeParse(value).success, value).toBe(true);
    expect(fields.map((f) => f.name)).not.toContain('posizione');
    expect(fields.map((f) => f.name)).not.toContain('ritirato');
  });

  it('every content path exists, as a folder for collections and a file for files', () => {
    expect(pathProblems(readConfig().content, root)).toEqual([]);
  });

  it('every media input folder exists', () => {
    for (const media of readConfig().media) {
      expect(existsSync(join(root, media.input)), media.input).toBe(true);
    }
  });

  it('images are written where the content files can reference them', () => {
    const images = readConfig().media.find((m) => m.name === 'immagini');
    expect(images?.output).toBe('../../assets/media');
  });

  it('every key of every content file is a declared field', () => {
    const config = readConfig();
    const problems = yamlFiles(join(root, 'src/content')).flatMap((file) => {
      const entry = config.content.find((e) => (e.type === 'file' ? e.path === file : e.path === dirname(file)));
      if (!entry) return [`${file}: nessuna voce del pannello`];
      const data = parse(readFileSync(join(root, file), 'utf8'));
      return undeclared(data, entry.fields).map((key) => `${file}: ${key}`);
    });
    expect(problems).toEqual([]);
  });

  it('references and media point to things that exist', () => {
    const config = readConfig();
    const collections = config.content.map((e) => e.name);
    const libraries = config.media.map((m) => m.name);
    for (const field of config.content.flatMap((e) => allFields(e.fields))) {
      if (field.type === 'reference') expect(collections, field.name).toContain(field.options?.collection);
      if (field.type === 'image' || field.type === 'file') expect(libraries, field.name).toContain(field.options?.media);
    }
  });

  it('sidebar order', () => {
    expect(readConfig().content.map((e) => e.name)).toEqual([
      'gare',
      'piloti',
      'titoli',
      'partner',
      'galleria',
      'impostazioni',
      'campionati',
    ]);
  });
});

describe('text the panel checks with a pattern', () => {
  const cases: { at: string; schema: z.ZodType; ok: string[]; bad: string[] }[] = [
    {
      at: 'gare.numero',
      schema: optional(carNumber),
      ok: ['', '#305 Platinum', '#522', '#7'],
      bad: ['305 Platinum', '# 305', 'Platinum #305', '#'],
    },
    {
      at: 'partner.link',
      schema: optional(webAddress),
      ok: ['', 'https://www.mylmu.app/', 'http://example.com', 'https://shop.example.it/pagina?x=1'],
      bad: ['www.mylmu.app', 'mylmu.app', 'javascript:alert(1)', 'mailto:info@example.com', 'https://localhost', 'https://exa mple.com', 'ftp://example.com'],
    },
    {
      at: 'impostazioni.instagram',
      schema: instagramProfile,
      ok: [
        'https://www.instagram.com/dragoneracing/',
        'https://instagram.com/dragoneracing',
        'https://www.instagram.com/dragone.racing_it/',
        'https://www.instagram.com/dragoneracing?igsh=MXVhbmR4',
      ],
      bad: ['www.instagram.com/dragoneracing', '@dragoneracing', 'https://www.facebook.com/dragoneracing', 'https://www.instagram.com/'],
    },
    {
      at: 'impostazioni.email',
      schema: teamEmail,
      ok: ['dragoneracingteam@gmail.com', 'info@dragone-racing.it'],
      bad: ['dragone racing@gmail.com', 'dragoneracing@gmail', '@gmail.com', 'mailto:info@dragone.it'],
    },
    {
      at: 'galleria.reel_youtube',
      schema: optional(youtubeLink),
      ok: [
        '',
        'https://youtu.be/dQw4w9WgXcQ',
        'https://youtu.be/dQw4w9WgXcQ?si=abc',
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s',
        'https://www.youtube.com/watch?feature=share&v=dQw4w9WgXcQ',
        'https://m.youtube.com/watch?v=dQw4w9WgXcQ',
        'https://youtube.com/shorts/dQw4w9WgXcQ',
        'https://www.youtube.com/embed/dQw4w9WgXcQ',
      ],
      bad: ['https://www.youtube.com/', 'https://vimeo.com/123456', 'youtu.be/dQw4w9WgXcQ', 'https://youtu.be/corto', 'https://www.youtube.com/@dragoneracing'],
    },
  ];

  const field = (at: string): Field | undefined => {
    const [entry, ...path] = at.split('.');
    let fields = readConfig().content.find((e) => e.name === entry)?.fields ?? [];
    let found: Field | undefined;
    for (const name of path) {
      found = fields.find((f) => f.name === name);
      fields = found?.fields ?? [];
    }
    return found;
  };

  for (const { at, schema, ok, bad } of cases) {
    it(`${at}: the panel accepts exactly what the build accepts, and explains why in Italian`, () => {
      const pattern = field(at)?.pattern;
      expect(pattern, 'pattern').toMatchObject({ regex: expect.any(String), message: expect.any(String) });
      const regex = new RegExp(typeof pattern === 'object' ? pattern.regex : '');
      for (const value of ok) {
        expect(regex.test(value), `panel «${value}»`).toBe(true);
        expect(schema.safeParse(value).success, `build «${value}»`).toBe(true);
      }
      for (const value of bad) {
        expect(regex.test(value), `panel «${value}»`).toBe(false);
        expect(schema.safeParse(value).success, `build «${value}»`).toBe(false);
      }
    });
  }
});
