import { mkdir, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/menu-sync/screenshots';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const results = [];
  for (const slug of [
    'dorucak',
    'supe-i-corbe',
    'mesa/crvena-mesa',
    'asian-bistro',
    'deserti/palacinke',
  ]) {
    const response = await page.goto(`http://localhost:3103/sr/jelovnik/${slug}`);
    await page.locator('[data-component="menu-layout"]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    const images = page.locator('[data-component="menu-product-image"] img');
    if (await images.count()) {
      await images.first().evaluate((image) => image.decode());
    }
    await page.screenshot({ path: `${directory}/${slug.replaceAll('/', '-')}.png` });
    results.push({
      slug,
      status: response.status(),
      cards: await page.locator('[data-component="menu-product-card"]').count(),
      photos: await images.count(),
    });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://localhost:3103/sr/jelovnik/deserti/palacinke');
  await page.screenshot({ path: `${directory}/pancakes-mobile.png` });
  results.push({
    mobileOverflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
  });
  await writeFile(`${directory}/report.json`, JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
