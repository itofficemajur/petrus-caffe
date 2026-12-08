import { mkdir, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const sources = {
  sr: '/rezervacije/',
  en: '/en/reservations/',
  hu: '/hu/asztalfoglalas/',
  de: '/de/reservierungen/',
  ru: '/ru/bronirovanie/',
};
const directory = 'migration/source/reservations';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext();
  const content = {};
  for (const [locale, path] of Object.entries(sources)) {
    const response = await context.request.get(`https://petruscaffe.com${path}`, {
      timeout: 60000,
    });
    if (!response.ok()) {
      throw new Error(`Reservations source unavailable: ${locale}`);
    }
    const html = await response.text();
    await writeFile(`${directory}/${locale}.html`, html);
    const page = await context.newPage();
    content[locale] = await page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const main = doc.querySelector('[data-elementor-type="wp-page"]');
      if (!main?.querySelector('form')) {
        throw new Error('Reservation form missing');
      }

      return {
        title: doc.title,
        description: doc.querySelector('meta[name="description"]')?.content || '',
        heading: main.querySelector('h1,h2')?.textContent.trim(),
        paragraphs: [
          ...main.querySelectorAll('.elementor-widget-text-editor .elementor-widget-container'),
        ].flatMap((el) => {
          const copy = el.cloneNode(true);
          copy.querySelectorAll('br').forEach((line) => line.replaceWith('\n'));

          return copy.textContent
            .split(/\n+/)
            .map((text) => text.trim())
            .filter(Boolean);
        }),
        fields: [...main.querySelectorAll('form .elementor-field-group')]
          .filter((el) => el.querySelector('label'))
          .map((group) => {
            const input = group.querySelector('input,select,textarea');

            return {
              label: group.querySelector('label').textContent.trim(),
              name: input.name,
              type:
                input.tagName === 'SELECT'
                  ? 'select'
                  : input.tagName === 'TEXTAREA'
                    ? 'textarea'
                    : input.type,
              placeholder: input.getAttribute('placeholder') || '',
              required: input.required,
              options: [...group.querySelectorAll('option')].map((el) => el.textContent.trim()),
            };
          }),
        submit: main.querySelector('button[type="submit"]').textContent.trim(),
      };
    }, html);
    await page.close();
    console.log(locale, JSON.stringify(content[locale]));
  }
  content.ru.fields[1].label = 'Дата';
  content.hu.fields[4].options[3] = 'Nemdohányzó';
  await writeFile('src/content/reservations.json', JSON.stringify(content, null, 2) + '\n');
  const url = 'https://petruscaffe.com/wp-content/uploads/2021/10/Petrus-pozadina.jpg';
  const image = await context.request.get(url);
  if (!image.ok() || !image.headers()['content-type']?.startsWith('image/')) {
    throw new Error('Reservations background unavailable');
  }
  await mkdir('public/images/reservations', { recursive: true });
  await writeFile('public/images/reservations/Petrus-pozadina.jpg', await image.body());
  await writeFile(
    'migration/reservations-assets.json',
    JSON.stringify(
      {
        sources,
        assets: [url],
        submission: 'Not connected; source form is captured for UI reference only.',
      },
      null,
      2,
    ) + '\n',
  );
} finally {
  await browser.close();
}
