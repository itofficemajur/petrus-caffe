import { mkdir, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/source/gallery';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const response = await page.goto('https://petruscaffe.com/galerija/', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  if (!response?.ok()) {
    throw new Error('Gallery source unavailable');
  }
  await writeFile(`${directory}/sr.html`, await response.text());
  await page.waitForTimeout(1500);
  for (let y = 0; y < (await page.locator('body').evaluate((el) => el.scrollHeight)); y += 800) {
    await page.evaluate((y) => scrollTo(0, y), y);
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(1000);
  const data = await page.evaluate(() => {
    function inspect(el) {
      const c = getComputedStyle(el),
        r = el.getBoundingClientRect();

      return {
        tag: el.tagName,
        id: el.getAttribute('data-id'),
        class: el.className,
        text: el.textContent.trim().slice(0, 120),
        x: r.x,
        y: r.y + scrollY,
        width: r.width,
        height: r.height,
        font: c.fontFamily,
        size: c.fontSize,
        weight: c.fontWeight,
        lineHeight: c.lineHeight,
        letterSpacing: c.letterSpacing,
        padding: c.padding,
        margin: c.margin,
        gap: c.gap,
        align: c.textAlign,
        background: c.backgroundImage,
        color: c.color,
      };
    }
    const main = document.querySelector('[data-elementor-type="wp-page"]');
    const footer = document.querySelector('[data-elementor-type="footer"]');

    return {
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.content,
      languages: [...document.querySelectorAll('link[hreflang]')].map((el) => ({
        lang: el.hreflang,
        url: el.href,
      })),
      gallery: [...main.querySelectorAll('a')].map((el) => ({ href: el.href, html: el.outerHTML })),
      main: [
        ...main.querySelectorAll(
          'section,h1,h2,h3,.elementor-gallery__container,.gallery,.e-gallery-container',
        ),
      ].map(inspect),
      footer: [
        footer,
        ...footer.querySelectorAll(
          'section,.elementor-column,.elementor-widget-container,.elementor-widget-text-editor,.elementor-heading-title,.elementor-social-icon,a,img,p',
        ),
      ]
        .map(inspect)
        .filter((el) => el.width > 0),
      styles: [...document.querySelectorAll('link[rel="stylesheet"]')].map((el) => el.href),
      backgrounds: [...main.querySelectorAll('*')]
        .filter((el) => getComputedStyle(el).backgroundImage !== 'none')
        .map(inspect),
    };
  });
  await writeFile(`${directory}/inspection.json`, JSON.stringify(data, null, 2));
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${directory}/original-desktop.png`, fullPage: true });
  const firstPhoto = page.locator('[data-elementor-type="wp-page"] .e-gallery-item').first();
  if (await firstPhoto.count()) {
    await firstPhoto.click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${directory}/original-lightbox.png` });
    await page.keyboard.press('Escape');
  }
  for (const width of [1920, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.locator('[data-elementor-type="footer"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    await writeFile(
      `${directory}/footer-${width}.json`,
      JSON.stringify(
        await page.evaluate(() => {
          const footer = document.querySelector('[data-elementor-type="footer"]');

          return [
            ...footer.querySelectorAll(
              'section,.elementor-column,.elementor-widget-text-editor,.elementor-heading-title,.elementor-social-icon,a,img',
            ),
          ]
            .map((el) => {
              const c = getComputedStyle(el),
                r = el.getBoundingClientRect();

              return {
                tag: el.tagName,
                id: el.getAttribute('data-id'),
                text: el.textContent.trim().slice(0, 100),
                x: r.x,
                width: r.width,
                height: r.height,
                size: c.fontSize,
                font: c.fontFamily,
                weight: c.fontWeight,
                lineHeight: c.lineHeight,
                letterSpacing: c.letterSpacing,
                padding: c.padding,
                margin: c.margin,
              };
            })
            .filter((el) => el.width > 0);
        }),
        null,
        2,
      ),
    );
    await page.screenshot({ path: `${directory}/footer-${width}.png`, fullPage: false });
  }
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: `${directory}/original-mobile.png`, fullPage: true });
  console.log(
    JSON.stringify({
      title: data.title,
      links: data.gallery.length,
      main: data.main,
      backgrounds: data.backgrounds.map((el) => ({ id: el.id, background: el.background })),
    }),
  );
} finally {
  await browser.close();
}
