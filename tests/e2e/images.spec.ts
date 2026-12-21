import { test, expect, type Browser } from '@playwright/test';

const photos = ['.hero .sl', '#chi-siamo .about-img img', '#rImg', '#media .bento img', '#unisciti > img'];

/** File pixels per CSS pixel for every content photo, as drawn (object-fit: cover enlarges wide photos). */
async function detail(browser: Browser, width: number, height: number, dpr: number) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr });
  const page = await context.newPage();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('http://localhost:4321/');
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
  });
  await page.waitForFunction(() => [...document.images].every((img) => img.complete));
  const result = await page.evaluate(async (selectors) => {
    const images = selectors.flatMap((s) => [...document.querySelectorAll<HTMLImageElement>(s)].map((img) => ({ s, img })));
    return Promise.all(
      images.map(async ({ s, img }) => {
        const file = new Image();
        file.src = img.currentSrc;
        await file.decode();
        const box = img.getBoundingClientRect();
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
