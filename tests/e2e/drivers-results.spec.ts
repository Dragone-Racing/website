import { test, expect } from '@playwright/test';

test.describe('drivers', () => {
  test('one button per active driver, then the open seat', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('button.r-item')).toHaveCount(6);
    const last = page.locator('.r-list li').last().locator('.r-item');
    await expect(last).toHaveClass(/open/);
    await expect(last).toHaveAttribute('href', '#unisciti');
    await expect(last).toContainText('Posto libero');
  });

  test('hovering a name shows that driver', async ({ page }) => {
    await page.goto('/');
    await page.locator('button.r-item').nth(1).hover();
    await expect(page.locator('#rLn')).toHaveText('Magnani');
    await expect(page.locator('#rImg')).toHaveAttribute('alt', 'Ritratto illustrato di Danilo Magnani');
    await expect(page.locator('button.r-item').nth(1)).toHaveAttribute('aria-current', 'true');
  });

  test('keyboard focus shows that driver', async ({ page }) => {
    await page.goto('/');
    await page.locator('button.r-item').nth(1).focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('button.r-item').nth(2)).toBeFocused();
    await expect(page.locator('#rLn')).toHaveText('Giordano');
  });
});

test.describe('results', () => {
  const visibleRows = '#ttBody tr:visible';

  test('ten rows by default, filters switch them', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator(visibleRows)).toHaveCount(10);
    const elms = page.locator('.tabs button', { hasText: 'ELMS' });
    await elms.click();
    await expect(elms).toHaveAttribute('aria-pressed', 'true');
    const groups = await page.locator(visibleRows).evaluateAll((rows) => rows.map((r) => r.getAttribute('data-g')));
    expect(groups.length).toBeGreaterThanOrEqual(1);
    expect(new Set(groups)).toEqual(new Set(['elms']));
    await page.locator('.tabs button', { hasText: 'Tutte' }).click();
    await expect(page.locator(visibleRows)).toHaveCount(10);
  });

  test('retired, podium and empty crew cells', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#ttBody .dnf').first()).toHaveText('DNF');
    const p2 = page.locator('#ttBody .tp span', { hasText: /^P2$/ }).first();
    await expect(p2).toHaveClass(/top3/);
    await expect(page.locator('#ttBody td.tr', { hasText: /^—$/ }).first()).toBeVisible();
  });

  test('a very long race name does not widen the page', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'only matters on a narrow screen');
    await page.goto('/');
    await page.locator('.tev').first().evaluate((el) => (el.textContent = 'X'.repeat(80)));
    const [scroll, inner] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    expect(scroll).toBeLessThanOrEqual(inner);
  });
});
