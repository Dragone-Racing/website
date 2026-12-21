import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { collectErrors, scrollThrough } from './helpers';

test('Italian home: language, alternates and contacts', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(page.locator('link[rel=alternate][hreflang=en]')).toHaveAttribute('href', /\/en\/$/);
  await expect(page.locator('link[rel=alternate][hreflang=it]')).toHaveCount(1);
  await expect(page.locator('link[rel=alternate][hreflang=x-default]')).toHaveCount(1);
  await expect(page.locator('#contatti a[href="mailto:dragoneracing2025@gmail.com"]')).toHaveCount(1);
});

test('English home', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.drawer')).toContainText('About us');
});

test('old /it/ address leads to the Italian home', async ({ page }) => {
  await page.goto('/it/');
  await page.waitForURL('http://localhost:4321/');
});

test('language switch keeps the section', async ({ page }, testInfo) => {
  const scope = testInfo.project.name === 'mobile' ? '.fbar' : '.nav .lang';
  await page.goto('/');
  await page.locator(scope).getByRole('link', { name: 'EN', exact: true }).click();
  await page.waitForURL('http://localhost:4321/en/');
  await page.goto('/#risultati');
  await page.locator(scope).getByRole('link', { name: 'EN', exact: true }).click();
  await page.waitForURL('http://localhost:4321/en/#risultati');
});

test('mobile menu opens', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'burger only on small screens');
  await page.goto('/');
  const burger = page.locator('#burger');
  await burger.click();
  await expect(page.locator('.nav')).toHaveClass(/open/);
  await expect(burger).toHaveAttribute('aria-expanded', 'true');
});

for (const path of ['/', '/en/']) {
  test(`page ${path}: no sideways scroll, every image loads, no console errors`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(path);
    await scrollThrough(page);
    await page.waitForFunction(() => [...document.images].every((img) => img.complete));
    const broken = await page.evaluate(() =>
      [...document.images].filter((img) => img.naturalWidth === 0).map((img) => img.currentSrc || img.src),
    );
    expect(broken).toEqual([]);
    const widths = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(widths[0]).toBeLessThanOrEqual(widths[1]);
    expect(errors).toEqual([]);
  });
}

test('the build references no external image or font host', () => {
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const file = join(dir, name);
      if (statSync(file).isDirectory()) walk(file);
      else if (/\.(html|css|js|xml|txt)$/.test(name)) {
        const text = readFileSync(file, 'utf8');
        if (/framerusercontent|fonts\.googleapis|fonts\.gstatic/.test(text)) offenders.push(file);
      }
    }
  };
  walk('dist');
  expect(offenders).toEqual([]);
});

test('headings never skip a level', async ({ page }) => {
  await page.goto('/');
  const skips = await page.evaluate(() => {
    const levels = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((h) => Number(h.tagName[1]));
    return levels.flatMap((level, i) => (i > 0 && level > levels[i - 1] + 1 ? [`h${levels[i - 1]} → h${level}`] : []));
  });
  expect(skips).toEqual([]);
});
