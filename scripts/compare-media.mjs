import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { chromium, webkit } from '@playwright/test';
import sharp from 'sharp';

const baseUrl = process.env.TRANSFER_PROFILE_URL || 'http://localhost:3103';
const directory = process.argv[2] || '/tmp/petrus-media';
await mkdir(directory, { recursive: true });
const variants = {
  before: {
    emblem: await readFile(`${directory}/emblem-before.svg`),
    texture: await readFile(`${directory}/marble-before.webp`),
  },
  after: {
    emblem: await readFile('public/images/home/petrus-emblem.svg'),
    texture: await readFile('public/images/home/Marble-Seamless-Texture.webp'),
  },
  resized: {
    emblem: await readFile(`${directory}/emblem-before.svg`),
    texture: await sharp(await readFile(`${directory}/marble-before.webp`))
      .resize(1280, 1280)
      .webp({ quality: 85, effort: 6 })
      .toBuffer(),
  },
};
const results = [];
for (const [name, engine] of Object.entries({ chrome: chromium, webkit })) {
  const browser = await engine.launch(name === 'chrome' ? { channel: 'chrome' } : {});
  try {
    for (const width of [390, 1440]) {
      for (const [variant, assets] of Object.entries(variants)) {
        const context = await browser.newContext({
          viewport: { width, height: width === 390 ? 844 : 1000 },
          reducedMotion: 'reduce',
          deviceScaleFactor: 2,
        });
        const page = await context.newPage();
        await page.route('**/images/home/petrus-emblem.svg', (route) =>
          route.fulfill({ body: assets.emblem, contentType: 'image/svg+xml' }),
        );
        await page.route('**/images/home/Marble-Seamless-Texture.webp', (route) =>
          route.fulfill({ body: assets.texture, contentType: 'image/webp' }),
        );
        await page.goto(`${baseUrl}/sr`, { waitUntil: 'load' });
        await page.locator('header a[hreflang="en"]').waitFor({ state: 'attached' });
        await page.evaluate(() => document.fonts.ready);
        await page
          .locator('[data-slot="hero-emblem"]')
          .screenshot({ path: `${directory}/${name}-${width}-${variant}-emblem.png` });
        if (variant === 'resized') {
          await page.addStyleTag({
            content: '[data-slot="panel"] { background-size: 2560px 2560px !important; }',
          });
        }
        const panel = page.locator('[data-component="home-feature"] [data-slot="panel"]').first();
        await panel.scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await panel.screenshot({ path: `${directory}/${name}-${width}-${variant}-panel.png` });
        await page.setContent(
          `<body style="margin:0"><div style="width:1024px;height:1024px;background:url(data:image/webp;base64,${assets.texture.toString('base64')}) -2048px -2048px/2560px 2560px repeat"><div style="width:100%;height:100%;background:#ffffff80"></div></div></body>`,
        );
        await page
          .locator('body > div')
          .screenshot({ path: `${directory}/${name}-${width}-${variant}-seam.png` });
        await context.close();
      }
      for (const kind of ['emblem', 'panel', 'seam']) {
        const before = await sharp(`${directory}/${name}-${width}-before-${kind}.png`)
          .ensureAlpha()
          .raw()
          .toBuffer();
        for (const variant of ['after', 'resized']) {
          const after = await sharp(`${directory}/${name}-${width}-${variant}-${kind}.png`)
            .ensureAlpha()
            .raw()
            .toBuffer();
          if (before.length !== after.length) {
            throw new Error('Comparison dimensions changed');
          }
          let sum = 0;
          let maximum = 0;
          let changed = 0;
          for (let index = 0; index < before.length; index += 1) {
            const delta = Math.abs(before[index] - after[index]);
            if (delta) {
              changed += 1;
            }
            sum += delta * delta;
            maximum = Math.max(maximum, delta);
          }
          results.push({
            engine: name,
            width,
            variant,
            kind,
            changedChannels: changed,
            rmse: Math.sqrt(sum / before.length),
            maximum,
          });
        }
      }
    }
  } finally {
    await browser.close();
  }
}
await writeFile(`${directory}/visual-comparison.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
