import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';

// The published site stays out of search engines until the domain switch.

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
  it('the published site asks not to be indexed on every page and offers no sitemap', () => {
    const env = publishedEnv();
    expect(env.PUBLIC_NOINDEX).toBe('true');
    const { out, files } = build(env);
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

  it('on the real domain the pages can be indexed and robots.txt lists the sitemap', () => {
    const { out } = build({ SITE_URL: 'https://dragoneracing.com', SITE_BASE: '/' });
    try {
      expect(readFileSync(join(out, 'index.html'), 'utf8')).not.toMatch(robotsMeta);
      expect(readFileSync(join(out, 'en/index.html'), 'utf8')).not.toMatch(robotsMeta);
      expect(existsSync(join(out, 'sitemap-index.xml'))).toBe(true);
      expect(readFileSync(join(out, 'robots.txt'), 'utf8')).toContain('Sitemap: https://dragoneracing.com/sitemap-index.xml');
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});
