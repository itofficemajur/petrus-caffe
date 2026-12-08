import { mkdir, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const directory = 'migration/source/privacy';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext();
try {
  const snapshots = await Promise.all(
    ['sr', 'en', 'hu', 'de', 'ru'].map(async (locale) => {
      const url = `https://petruscaffe.com/${locale === 'sr' ? '' : `${locale}/`}politika-privatnosti/`;
      const response = await context.request.get(url, { timeout: 45000 });
      if (!response.ok()) {
        throw new Error(`Privacy source unavailable: ${url}`);
      }
      const html = await response.text();
      await writeFile(`${directory}/${locale}.html`, html);
      const page = await context.newPage();
      const data = await page.evaluate(
        ({ html, url }) => {
          const doc = new DOMParser().parseFromString(html, 'text/html');
          const main = doc.querySelector('[data-elementor-type="wp-page"]');
          if (!main) {
            throw new Error('Privacy content missing');
          }
          function inline(element) {
            const spans = [];
            function visit(node, href) {
              if (node.nodeType === Node.TEXT_NODE && node.textContent) {
                spans.push(href ? { text: node.textContent, href } : { text: node.textContent });
              } else if (node.nodeType === Node.ELEMENT_NODE) {
                if (node.tagName === 'BR') {
                  spans.push({ text: '\n' });
                } else {
                  for (const child of node.childNodes) {
                    visit(child, node.tagName === 'A' ? node.getAttribute('href') : href);
                  }
                }
              }
            }
            visit(element);

            return spans;
          }
          const blocks = [...main.querySelectorAll('h1,h2,h3,h4,p,ul,ol')]
            .filter((el) => !el.closest('li') && el.textContent.trim())
            .map((el) => ({
              type: /^H/.test(el.tagName)
                ? 'heading'
                : ['UL', 'OL'].includes(el.tagName)
                  ? 'list'
                  : 'paragraph',
              text: el.textContent.trim(),
              spans: inline(el),
              items: ['UL', 'OL'].includes(el.tagName) ? [...el.children].map(inline) : [],
            }));

          return {
            source: url,
            title: doc.title,
            description: doc.querySelector('meta[name="description"]')?.content || '',
            blocks,
          };
        },
        { html, url },
      );
      await page.close();
      console.log(
        locale,
        data.blocks.length,
        data.blocks.slice(0, 3).map((block) => block.text.slice(0, 100)),
      );

      return [locale, data];
    }),
  );
  await writeFile(
    'src/content/privacy.json',
    JSON.stringify(Object.fromEntries(snapshots), null, 2) + '\n',
  );
} finally {
  await browser.close();
}
