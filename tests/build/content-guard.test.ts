import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { parse, stringify } from 'yaml';

// Builds a copy of the project with one content change, the way a save from the
// panel would, and checks whether the build lets it through.

const root = resolve(import.meta.dirname, '../..');
const SKIP = new Set(['node_modules', 'dist', '.astro', '.git', 'test-results', 'playwright-report']);

type Data = Record<string, unknown>;

function firstFile(dir: string, folder: string): string {
  const base = join(dir, 'src/content', folder);
  const [name] = readdirSync(base).filter((f) => f.endsWith('.yaml')).sort();
  return join(base, name);
}

function edit(file: string, change: (data: Data) => void): void {
  const data = parse(readFileSync(file, 'utf8')) as Data;
  change(data);
  writeFileSync(file, stringify(data));
}

function build(
  mutate?: (dir: string) => void,
  inspect?: (out: string) => string,
): { code: number; output: string } {
  const dir = mkdtempSync(join(tmpdir(), 'dr-guard-'));
  try {
    cpSync(root, dir, {
      recursive: true,
      filter: (src) => !SKIP.has(relative(root, src).split('/')[0]),
    });
    symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
    mutate?.(dir);
    const result = spawnSync(join(root, 'node_modules/.bin/astro'), ['build'], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, FORCE_COLOR: '0' },
    });
    const seen = result.status === 0 && inspect ? `\nseen: ${inspect(join(dir, 'dist'))}` : '';
    return { code: result.status ?? 1, output: `${result.stdout}\n${result.stderr}${seen}` };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('content guard', () => {
  it('builds the content as it is', () => {
    const { code, output } = build();
    expect(code, output).toBe(0);
  });

  it('accepts optional fields emptied in the panel', () => {
    const { code, output } = build((dir) =>
      edit(firstFile(dir, 'gare'), (race) => {
        race.numero = '';
        race.vettura = '';
        race.campionato = '';
      }),
    );
    expect(code, output).toBe(0);
  });

  it('stops a race that names a driver who does not exist', () => {
    const { code, output } = build((dir) =>
      edit(firstFile(dir, 'gare'), (race) => {
        race.piloti = ['src/content/piloti/nessuno.yaml'];
      }),
    );
    expect(code).not.toBe(0);
    expect(output).toContain('pilota "nessuno" non trovato');
  });

  it('stops a race saved without a result and says what to choose', () => {
    const { code, output } = build((dir) =>
      edit(firstFile(dir, 'gare'), (race) => {
        delete race.risultato;
      }),
    );
    expect(code).not.toBe(0);
    expect(output).toContain('Scegli il risultato: una posizione oppure Ritirato (DNF)');
  });

  it('shows a season typed in lowercase in capitals', () => {
    const { code, output } = build((dir) => {
      edit(firstFile(dir, 'gare'), (race) => {
        race.stagione = 's99';
      });
      edit(firstFile(dir, 'titoli'), (title) => {
        title.stagione = 's98';
      });
    }, (out) => {
      const html = readFileSync(join(out, 'index.html'), 'utf8');
      return [html.includes('S99'), html.includes('s99'), html.includes('Stagione 98')].join();
    });
    expect(code, output).toBe(0);
    expect(output).toContain('seen: true,false,true');
  });

  it('stops a partner whose logo file is missing', () => {
    const { code } = build((dir) =>
      edit(firstFile(dir, 'partner'), (p) => {
        p.logo = '../../assets/media/manca.png';
      }),
    );
    expect(code).not.toBe(0);
  });
});
