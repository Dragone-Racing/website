import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { parse } from 'yaml';

interface Field {
  name: string;
  type: string;
  fields?: Field[];
  options?: { collection?: string; media?: string };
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

describe('.pages.yml', () => {
  it('every content path exists, as a folder for collections and a file for files', () => {
    for (const entry of readConfig().content) {
      const full = join(root, entry.path);
      expect(existsSync(full), entry.path).toBe(true);
      expect(statSync(full).isDirectory(), entry.path).toBe(entry.type === 'collection');
    }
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
