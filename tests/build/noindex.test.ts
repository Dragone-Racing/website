import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';

// The published site can be found on search engines; PUBLIC_NOINDEX=true keeps a build out of them.

const root = resolve(import.meta.dirname, '../..');

interface Step {
  id?: string;
  env?: Record<string, string>;
}

/** The variables the deploy workflow builds with. */
function publishedEnv(): Record<string, string> {
  const workflow = parse(readFileSync(join(root, '.github/workflows/deploy.yml'), 'utf8')) as {
    jobs: { build: { steps: Step[] } };
  };
  return workflow.jobs.build.steps.find((s) => s.id === 'build')?.env ?? {};
}

function build(env: Record<string, string>): { out: string; files: string[] } {
  const out = mkdtempSync(join(tmpdir(), 'dr-noindex-'));
  const { PUBLIC_NOINDEX: _, ...base } = process.env;
  const result = spawnSync(join(root, 'node_modules/.bin/astro'), ['build', '--outDir', out], {
    cwd: root,
    encoding: 'utf8',
    env: { ...base, FORCE_COLOR: '0', ...env },
  });
  expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
  return { out, files: readdirSync(out, { recursive: true, encoding: 'utf8' }) };
}

const robotsMeta = /<meta name="robots" content="noindex"\s*\/?>/g;

describe('search engines', () => {
  it('with PUBLIC_NOINDEX every page asks not to be indexed and there is no sitemap', () => {
    const { out, files } = build({ ...publishedEnv(), PUBLIC_NOINDEX: 'true' });
    try {
      const pages = files.filter((f) => f.endsWith('.html'));
      expect(pages.sort()).toEqual(['en/index.html', 'index.html', 'it/index.html']);
      for (const page of pages) {
        expect(readFileSync(join(out, page), 'utf8').match(robotsMeta), page).toHaveLength(1);
      }
      expect(files.filter((f) => f.startsWith('sitemap'))).toEqual([]);
      expect(readFileSync(join(out, 'robots.txt'), 'utf8')).not.toMatch(/Sitemap:/);
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });

  it('the published site can be indexed, old Italian address included, and robots.txt lists the sitemap', () => {
    const { out } = build(publishedEnv());
    try {
      for (const page of ['index.html', 'en/index.html', 'it/index.html']) {
        expect(readFileSync(join(out, page), 'utf8'), page).not.toMatch(robotsMeta);
      }
      expect(existsSync(join(out, 'sitemap-index.xml'))).toBe(true);
      expect(readFileSync(join(out, 'robots.txt'), 'utf8')).toContain('Sitemap: https://dragoneracing.com/sitemap-index.xml');
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});
