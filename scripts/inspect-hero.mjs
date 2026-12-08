import { mkdir, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/source/hero';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  const measurements = [];
  for (const [source, url] of [
    ['original', 'https://petruscaffe.com/'],
    ['local', 'http://localhost:3000/sr'],
  ]) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(1800);
    for (const [width, height] of [
      [1440, 1000],
      [1920, 1080],
      [1024, 900],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(200);
      const data = await page.evaluate((source) => {
        const inspect = (element) => {
          const s = getComputedStyle(element),
            r = element.getBoundingClientRect();

          return {
            tag: element.tagName,
            class: element.getAttribute('class'),
            id: element.dataset.id,
            x: r.x,
            y: r.y,
            width: r.width,
            height: r.height,
            position: s.position,
            top: s.top,
            padding: s.padding,
            margin: s.margin,
            align: s.alignItems,
            justify: s.justifyContent,
            objectPosition: s.objectPosition,
            background: s.backgroundImage,
            backgroundPosition: s.backgroundPosition,
            backgroundSize: s.backgroundSize,
            animation: s.animation,
            transform: s.transform,
            transformOrigin: s.transformOrigin,
            src: element.getAttribute('src'),
          };
        };
        const main = document.querySelector('[data-elementor-type="wp-page"]');
        const section =
          source === 'original'
            ? main?.querySelector('section')
            : document.querySelector('[data-component="home-hero"]');

        return {
          source,
          viewport: { width: innerWidth, height: innerHeight },
          title: document.title,
          section: section ? inspect(section) : null,
          children: section
            ? [...section.querySelectorAll('*')]
                .filter((element) =>
                  element.matches(
                    'svg,img,h1,h2,.elementor-slide-heading,.swiper-slide,.swiper-slide-bg,.swiper-slide-contents,.swiper-slide-inner,.elementor-icon,.elementor-widget-container,.elementor-container',
                  ),
                )
                .map(inspect)
            : [],
        };
      }, source);
      measurements.push(data);
      await page.screenshot({ path: `${directory}/${source}-${width}.png` });
    }
  }
  await writeFile(`${directory}/inspection.json`, JSON.stringify(measurements, null, 2));
  console.log(JSON.stringify(measurements, null, 2));
} finally {
  await browser.close();
}
