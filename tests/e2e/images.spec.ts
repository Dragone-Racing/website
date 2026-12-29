import { test, expect, type Browser } from '@playwright/test';

const photos = ['.hero .sl', '#chi-siamo .about-img img', '#rImg', '#media .bento img', '#unisciti img'];

/** File pixels per CSS pixel for every content photo, as drawn (object-fit: cover enlarges wide photos). */
async function detail(browser: Browser, width: number, height: number, dpr: number) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr });
  const page = await context.newPage();
  await page.goto('http://localhost:4321/');
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
  });
  await page.waitForFunction(() => [...document.images].every((img) => img.complete && img.currentSrc));
  const result = await page.evaluate(async (selectors) => {
    const images = selectors.flatMap((s) => [...document.querySelectorAll<HTMLImageElement>(s)].map((img) => ({ s, img })));
    return Promise.all(
      images.map(async ({ s, img }) => {
        const file = new Image();
        file.src = img.currentSrc;
        await file.decode();
        const box = { width: img.offsetWidth, height: img.offsetHeight }; // without the slide's zoom
        const cover = getComputedStyle(img).objectFit === 'cover';
        const drawn = cover ? Math.max(box.width, (box.height * file.naturalWidth) / file.naturalHeight) : box.width;
        return { name: s, ratio: file.naturalWidth / drawn };
      }),
    );
  }, photos);
  await context.close();
  return result;
}

test.describe('photos stay sharp', () => {
  for (const [label, width, height, dpr] of [
    ['phone', 390, 844, 3],
    ['retina laptop', 1440, 900, 2],
  ] as const) {
    test(`${label}: no photo is stretched past its file, the opening has detail to spare`, async ({ browser }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop', 'the test sets up its own screens');
      const photos = await detail(browser, width, height, dpr);
      expect(photos.length).toBeGreaterThanOrEqual(12);
      for (const { name, ratio } of photos) expect(ratio, name).toBeGreaterThanOrEqual(1);
      for (const { ratio } of photos.filter((p) => p.name === '.hero .sl')) expect(ratio).toBeGreaterThanOrEqual(1.3);
    });
  }
});

test('on a phone the opening shows the whole photo, framed per slide like the mockup', async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'the test sets up its own screen');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  const page = await context.newPage();
  await page.goto('http://localhost:4321/');
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('.hero .sl')].every((i) => i.complete && i.currentSrc));
  const shapes = await page.locator('.hero .sl').evaluateAll((imgs) =>
    Promise.all(
      (imgs as HTMLImageElement[]).map(async (img) => {
        const file = new Image();
        file.src = img.currentSrc;
        await file.decode();
        return { aspect: file.naturalWidth / file.naturalHeight, position: getComputedStyle(img).objectPosition };
      }),
    ),
  );
  await context.close();
  for (const { aspect } of shapes) expect(aspect).toBeGreaterThan(2);
  expect(shapes.map((s) => s.position)).toEqual(['50% 55%', '45% 50%', '60% 60%']);
});

test('the first slide loads with the page, the others only once it has loaded', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('.hero .sl')].every((i) => i.complete && i.currentSrc));
  const afterLoad = await page.locator('.hero .sl').evaluateAll((imgs) => {
    const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    return (imgs as HTMLImageElement[]).map((img) => performance.getEntriesByName(img.currentSrc)[0].startTime >= nav.loadEventStart);
  });
  expect(afterLoad).toEqual([false, true, true]);
});

test('with reduced motion the slides that never show are not downloaded', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'networkidle' });
  const sources = await page.locator('.hero .sl').evaluateAll((imgs) => (imgs as HTMLImageElement[]).map((i) => i.currentSrc !== ''));
  expect(sources).toEqual([true, false, false]);
});

test('without JavaScript the opening stays on the first slide', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://localhost:4321/');
  await expect(page.locator('.hero .s1')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.hero .s1')).toHaveCSS('opacity', '1');
  await expect(page.locator('.hero .s2')).toBeHidden();
  await expect(page.locator('.hero .s3')).toBeHidden();
  await context.close();
});

test('photos come as AVIF, with WebP for older browsers', async ({ page }) => {
  await page.goto('/');
  const photos = page.locator('.hero .sl, .about-img img, #media .bento img, #unisciti img');
  await expect(photos).toHaveCount(11);
  for (const photo of await photos.all()) {
    await photo.evaluate((i) => i.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.currentSrc)).toMatch(/\.avif$/);
    expect(await photo.evaluate((i: HTMLImageElement) => i.src)).toMatch(/\.webp$/);
  }
});

test('loading the later slides leaves other data-src attributes alone (the reel dialog has one)', async ({ page }) => {
  await page.route('http://localhost:4321/', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace('</main>', '<dialog id="prova" data-src="/video.mp4"></dialog></main>');
    await route.fulfill({ response, body });
  });
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector<HTMLImageElement>('.hero .s3')?.currentSrc);
  await expect(page.locator('#prova')).toHaveAttribute('data-src', '/video.mp4');
});
