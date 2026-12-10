import { mkdir, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/source/bar/features';
await mkdir(directory, { recursive: true });
await mkdir('public/images/bar', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const response = await context.request.get('https://petruscaffe.com/bar/', { timeout: 60000 });
  if (!response.ok()) {
    throw new Error(`Bar source unavailable: ${response.status()}`);
  }
  const html = await response.text();
  await writeFile(`${directory}/sr.html`, html);
  const reference = await page.evaluate((html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const widgets = [...doc.querySelectorAll('[data-widget_type="slides.default"]')].map(
      (widget) => ({
        id: widget.dataset.id,
        settings: JSON.parse(widget.dataset.settings || '{}'),
        slides: [...widget.querySelectorAll('.swiper-slide')].map((slide) =>
          [...slide.classList].find((name) => name.startsWith('elementor-repeater-item-')),
        ),
      }),
    );
    const styles = [...doc.querySelectorAll('link[rel="stylesheet"]')]
      .map((link) => link.href)
      .filter((url) => /post-(8010|8006)\.css/.test(url));

    return { widgets, styles };
  }, html);
  const styles = await Promise.all(
    reference.styles.map(async (url) => {
      const response = await context.request.get(url, { timeout: 60000 });
      if (!response.ok()) {
        throw new Error(`Bar CSS request failed: ${response.status()}`);
      }
      const css = await response.text();
      await writeFile(`${directory}/${new URL(url).pathname.split('/').pop()}`, css);

      return css;
    }),
  );
  const rules = styles.join('\n').split('}');
  const features = reference.widgets
    .filter((widget) => widget.id !== '7382ca1')
    .map((widget) => ({
      ...widget,
      images: widget.slides.map((slide) => {
        const rule = rules.find(
          (rule) =>
            rule.includes(`elementor-element-${widget.id}`) &&
            rule.includes(slide) &&
            rule.includes('background-image:'),
        );
        const url = rule?.match(/background-image:\s*url\(["']?([^"')]+)["']?\)/)?.[1];
        if (!url) {
          throw new Error(`Missing source background for widget ${widget.id}/${slide}`);
        }

        return {
          url,
          path: `/images/bar/${decodeURIComponent(new URL(url).pathname.split('/').pop())}`,
        };
      }),
    }));
  const images = [
    ...new Map(
      features.flatMap((feature) => feature.images).map((image) => [image.url, image]),
    ).values(),
  ];
  for (const image of images) {
    const response = await context.request.get(image.url, { timeout: 60000 });
    if (!response.ok()) {
      throw new Error(`Bar photograph request failed: ${response.status()}`);
    }
    await writeFile(`public${image.path}`, await response.body());
    console.log(`Downloaded ${image.path}`);
  }
  await writeFile(`${directory}/reference.json`, JSON.stringify(reference, null, 2) + '\n');
  await writeFile(
    'migration/bar-feature-assets.json',
    JSON.stringify(
      {
        source: 'https://petruscaffe.com/bar/',
        features,
        note: 'Original decorative feature photographs only. Product images remain managed separately in Contentful. Owner requested the shared 3000ms slideshow instead of the captured 10000ms source timing.',
      },
      null,
      2,
    ) + '\n',
  );
  console.log(
    JSON.stringify(
      features.map((feature) => ({
        id: feature.id,
        images: feature.images.map((image) => image.path),
      })),
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
