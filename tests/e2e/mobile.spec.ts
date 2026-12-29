import { test, expect, type Page } from '@playwright/test';

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'phone layout');
});

/** Headings (and menu links) whose text runs past their own box or the screen. */
function overflowing(page: Page, selector: string): Promise<string[]> {
  return page.locator(selector).evaluateAll((elements) =>
    elements.flatMap((el) => {
      const box = el.getBoundingClientRect();
      if (box.width === 0) return [];
      const range = document.createRange();
      range.selectNodeContents(el);
      const right = Math.max(...[...range.getClientRects()].map((r) => r.right));
      const limit = Math.min(window.innerWidth, box.right - parseFloat(getComputedStyle(el).paddingRight));
      return right > limit + 0.5 ? [`${el.textContent?.trim().slice(0, 30)} (${Math.round(right)} > ${Math.round(limit)})`] : [];
    }),
  );
}

for (const width of [320, 340, 360, 390]) {
  for (const path of ['/', '/en/']) {
    test(`big titles fit a ${width} px screen on ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      expect(await overflowing(page, 'main h1, main h2, main h3, footer h2, footer h3')).toEqual([]);
      await page.locator('#burger').click();
      await expect(page.locator('.drawer')).toBeInViewport();
      expect(await overflowing(page, '.drawer a')).toEqual([]);
    });
  }
}

test('the phone menu has the language switch, and it keeps the section', async ({ page }) => {
  await page.goto('/#risultati');
  await page.locator('#burger').click();
  const en = page.locator('.drawer [data-lang-link]', { hasText: 'EN' });
  await expect(en).toBeVisible();
  await expect(page.locator('.drawer [data-lang-link].on')).toHaveText('IT');
  await en.click();
  await expect(page).toHaveURL(/\/en\/#risultati$/);
});

test('the closed phone menu cannot be reached with the keyboard, and Esc closes it', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.drawer')).toHaveCSS('visibility', 'hidden');
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('.drawer')))).toBe(false);
  }

  await page.locator('#burger').click();
  await expect(page.locator('.drawer')).toHaveCSS('visibility', 'visible');
  await page.keyboard.press('Escape');
  await expect(page.locator('#burger')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#burger')).toBeFocused();
  await expect(page.locator('.drawer')).toHaveCSS('visibility', 'hidden');
});
