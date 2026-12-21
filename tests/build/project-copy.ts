import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { parse, stringify } from 'yaml';

// Builds a copy of the project with some content changed, the way a save from the
// panel would, and reports whether the build lets it through.

export const root = resolve(import.meta.dirname, '../..');
const SKIP = new Set(['node_modules', 'dist', '.astro', '.git', 'test-results', 'playwright-report']);

export type Data = Record<string, unknown>;

export function firstFile(dir: string, folder: string): string {
  const base = join(dir, 'src/content', folder);
  const [name] = readdirSync(base).filter((f) => f.endsWith('.yaml')).sort();
  return join(base, name);
}

export function edit(file: string, change: (data: Data) => void): void {
  const data = parse(readFileSync(file, 'utf8')) as Data;
  change(data);
  writeFileSync(file, stringify(data));
}

export function build(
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
