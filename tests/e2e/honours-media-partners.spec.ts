import { test, expect } from '@playwright/test';

test.describe('palmarès', () => {
  test('race wins show 1°, titles show Campioni, podiums only 2° or 3°', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#palmares .win').first()).toBeVisible();
    const raceBigs = await page.locator('#palmares .win .big:not(.t)').allTextContents();
    expect(raceBigs.length).toBeGreaterThanOrEqual(1);
    expect(new Set(raceBigs)).toEqual(new Set(['1°']));
    await expect(page.locator('#palmares .win .big.t')).toHaveText(['Campioni']);
    const pods = await page.locator('#palmares .pod .n').allTextContents();
    expect(pods.length).toBeGreaterThanOrEqual(1);
    for (const p of pods) expect(['2°', '3°']).toContain(p);
    const lead = page.locator('#palmares .lead');
    await expect(lead).toContainText('vittorie');
    await expect(lead).toContainText('podi');
  });

  test('English labels', async ({ page }) => {
    await page.goto('/en/');
    await expect(page.locator('#palmares .win .big.t')).toHaveText(['Champions']);
    await expect(page.locator('#palmares .lead')).toContainText('wins');
    await expect(page.locator('#palmares .lead')).toContainText('podiums');
  });
});

test('a very long race name keeps every palmarès card inside the screen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'only matters on a narrow screen');
  await page.goto('/');
  await page.evaluate(() => {
    const long = 'NÜRBURGRINGNORDSCHLEIFE24HSIMRACINGENDURANCE';
    document.querySelector('#palmares .win h3')!.textContent = long;
    document.querySelector('#palmares .pod h3')!.textContent = long;
  });
  const spilled = await page.locator('#palmares .win, #palmares .pod').evaluateAll((cards) =>
    cards
      .filter((c) => c.getBoundingClientRect().right > window.innerWidth + 0.5 || c.scrollWidth > c.clientWidth + 0.5)
      .map((c) => c.querySelector('h3')?.textContent),
  );
  expect(spilled).toEqual([]);
});

for (const path of ['/', '/en/']) {
  test(`champions label fits beside the trophy on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const box = await page.locator('#palmares .win .big.t').evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return {
        textRight: range.getBoundingClientRect().right,
        iconLeft: el.closest('.win')!.querySelector('svg.tr')!.getBoundingClientRect().left,
      };
    });
    expect(box.textRight).toBeLessThanOrEqual(box.iconLeft);
  });
}

test('media: six photos in the bento layout, then Instagram', async ({ page }) => {
  await page.goto('/');
  const figures = page.locator('#media .bento figure');
  await expect(figures).toHaveCount(6);
  const classes = await figures.evaluateAll((els) => els.map((el) => el.className));
  expect(classes[0]).toMatch(/\ba\b/);
  expect(classes[1]).toMatch(/\bb\b/);
  expect(classes[4]).toMatch(/\be\b/);
  const last = page.locator('#media .bento > *').last();
  await expect(last).toHaveClass(/\big\b/);
  expect(await last.evaluate((el) => el.tagName)).toBe('A');
  await expect(last).toContainText('@dragoneracing');
});

test.describe('partners', () => {
  test('one accessible logo per partner, in order', async ({ page }) => {
    await page.goto('/');
    const items = page.locator('#partner .mq-i:not([aria-hidden])');
    await expect(items).toHaveCount(4);
    const names = await items.locator('img').evaluateAll((imgs) => imgs.map((i) => i.getAttribute('alt')));
    expect(names).toEqual(['MyLMU', 'PUFF Via Bologna', 'SimEndurance', 'AndryX Liveries']);
  });

  test('outgoing links open in a new tab, copies are hidden and not focusable', async ({ page }) => {
    await page.goto('/');
    const links = page.locator('#partner a.mq-i');
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener');
    }
    const hidden = page.locator('#partner .mq-i[aria-hidden="true"]');
    expect(await hidden.count()).toBeGreaterThan(0);
    const bad = await hidden.evaluateAll((els) =>
      els.filter((el) => el.querySelector('img')?.getAttribute('alt') !== '' || (el.tagName === 'A' && el.getAttribute('tabindex') !== '-1')).length,
    );
    expect(bad).toBe(0);
  });

  test('logos sit in the middle of their tiles and the strip is as tall as a tile', async ({ page }) => {
    await page.goto('/');
    const m = await page.locator('#partner .mq-i').first().evaluate((item) => {
      const tile = item.getBoundingClientRect();
      const logo = item.querySelector('img')!.getBoundingClientRect();
      const strip = item.closest('.mq')!.getBoundingClientRect();
      return {
        offCentre: Math.abs(logo.top + logo.height / 2 - (tile.top + tile.height / 2)),
        stripExtra: strip.height - tile.height,
      };
    });
    expect(m.offCentre).toBeLessThanOrEqual(2);
    expect(m.stripExtra).toBeLessThanOrEqual(1);
  });

  test('become a partner writes an email', async ({ page }) => {
    await page.goto('/');
    const href = await page.locator('#partner .pnote a').getAttribute('href');
    expect(href).toMatch(/^mailto:/);
    expect(href).toContain('subject=Partnership%20Dragone%20Racing');
  });
});

test('join: email with the subject filled in', async ({ page }) => {
  await page.goto('/');
  const subject = encodeURIComponent('Voglio correre con Dragone Racing');
  await expect(page.locator(`#unisciti a[href="mailto:dragoneracing2025@gmail.com?subject=${subject}"]`)).toHaveCount(1);
});
