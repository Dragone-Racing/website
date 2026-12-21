import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, stringify } from 'yaml';
import { build, root } from './project-copy';

// Whatever the panel lets an editor save must also pass the build. This writes, for every
// kind of content, the smallest entry the panel accepts (required fields only) and builds.

type Pattern = string | { regex: string; message?: string };
interface Field {
  name: string;
  type: string;
  required?: boolean;
  default?: unknown;
  list?: boolean | { min?: number; max?: number };
  pattern?: Pattern;
  fields?: Field[];
  options?: {
    values?: (string | { value: string })[];
    multiple?: boolean;
    collection?: string;
  };
}
interface Entry {
  name: string;
  type: 'collection' | 'file';
  path: string;
  fields: Field[];
}

/** Values for required text fields that the panel checks with a pattern. */
const SAMPLES: Record<string, string> = {
  email: 'team@example.com',
  instagram: 'https://www.instagram.com/prova/',
};

const config = parse(readFileSync(join(root, '.pages.yml'), 'utf8')) as { content: Entry[] };
const firstImage = readdirSync(join(root, 'src/assets/media')).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort()[0];

function firstEntryPath(collection: string): string {
  const entry = config.content.find((e) => e.name === collection);
  if (!entry) throw new Error(`collezione ${collection} non trovata`);
  const [name] = readdirSync(join(root, entry.path)).filter((f) => f.endsWith('.yaml')).sort();
  return `${entry.path}/${name}`;
}

function minItems(field: Field): number | undefined {
  if (!field.list) return undefined;
  return field.list === true ? 0 : (field.list.min ?? 0);
}

/** A value the panel accepts for a required field. */
function sample(field: Field): unknown {
  switch (field.type) {
    case 'string':
    case 'text':
      return SAMPLES[field.name] ?? 'Prova';
    case 'number':
      return 1.5; // the panel's number field accepts decimals
    case 'date':
      return '2026-12-21';
    case 'boolean':
      return field.default ?? false;
    case 'select': {
      const first = field.options?.values?.[0];
      const value = typeof first === 'object' ? first.value : first;
      return field.options?.multiple ? [value] : value;
    }
    case 'reference': {
      const path = firstEntryPath(field.options?.collection ?? '');
      return field.options?.multiple ? [path] : path;
    }
    case 'image':
      return `../../assets/media/${firstImage}`;
    case 'object':
      return smallest(field.fields ?? []);
    default:
      throw new Error(`tipo di campo non gestito dal test: ${field.type}`);
  }
}

/** The smallest content the panel lets an editor save: only what it requires. */
function smallest(fields: Field[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    const items = minItems(field);
    if (items !== undefined) {
      if (items > 0) out[field.name] = Array.from({ length: items }, () => sample({ ...field, list: undefined }));
    } else if (field.required) {
      out[field.name] = sample(field);
    }
  }
  return out;
}

describe('panel and build agree', () => {
  it('the smallest entry the panel lets you save builds, for every kind of content', () => {
    const written: string[] = [];
    const { code, output } = build((dir) => {
      for (const entry of config.content) {
        const file = entry.type === 'file' ? entry.path : `${entry.path}/zz-minimo.yaml`;
        writeFileSync(join(dir, file), stringify(smallest(entry.fields)));
        written.push(file);
      }
    });
    expect(written).toHaveLength(config.content.length);
    expect(code, output).toBe(0);
  });
});
