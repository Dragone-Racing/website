import { test, expect } from '@playwright/test';

test('hero: title, three slides with captions, slogan', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.hero h1')).toContainText('Dragone');
  await expect(page.locator('.hero h1')).toContainText('Racing');
  await expect(page.locator('.hero .sl')).toHaveCount(3);
  await expect(page.locator('.caps span')).toHaveText([
    'Ferrari 499P · #305',
    'Porsche 911 GT3 R · #305',
    'Porsche 911 GT3 R · LMGT3',
  ]);
  await expect(page.locator('.hero-p')).toHaveText(
    "Ancora ci rialziamo. Un team italiano di simracing che corre l'endurance come una famiglia.",
  );
});

test('hero slogan in English', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('.hero-p')).toHaveText(
    'Still we rise. An Italian simracing team that races endurance like a family.',
  );
});

test('ticker: six visible items, copies hidden from screen readers', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.ticker .track > span:not([aria-hidden])')).toHaveCount(6);
  await expect(page.locator('.ticker .track > span[aria-hidden="true"]')).toHaveCount(6);
});

test('no reel button without a reel', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-reel-open]')).toHaveCount(0);
});

test('about: four stats and three pillars', async ({ page }) => {
  await page.goto('/');
  const stats = page.locator('#chi-siamo .stats b');
  await expect(stats).toHaveCount(4);
  const values = await stats.allTextContents();
  for (const v of values.slice(0, 3)) expect(v).toMatch(/^\d+$/);
  expect(values[3]).toBe('#305');
  await expect(page.locator('#chi-siamo .pillars li')).toHaveCount(3);
});

test('slides stop moving when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const name = await page.locator('.hero .sl').first().evaluate((el) => getComputedStyle(el).animationName);
  expect(name).toBe('none');
});
