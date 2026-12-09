import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

import { chromium } from '@playwright/test';

const project = process.cwd();
const parent = path.dirname(project);
const sourceName = (await readdir(parent)).find((name) => name.endsWith('Petrus.html'));
if (!sourceName) {
  throw new Error('Saved Bar HTML is missing');
}
const sourcePath = path.join(parent, sourceName);
const resourceDirectory = path.join(parent, sourceName.replace(/\.html$/, '_files'));
const output = path.join(project, 'migration/source/bar/saved');
await mkdir(output, { recursive: true });
const media = new Map();
for (const folder of ['bar', 'home', 'contact', 'gallery', 'reservations']) {
  const directory = path.join(project, 'public/images', folder);
  try {
    for (const name of await readdir(directory)) {
      if (!media.has(name)) {
        media.set(name, path.join(directory, name));
      }
    }
  } catch {
    /* An optional asset directory may not exist yet. */
  }
}
const missing = new Set();
function assetUrl(value) {
  if (/^(data:|#)/.test(value)) {
    return value;
  }
  const name = decodeURIComponent(value.replace(/["']/g, '').split(/[?#]/)[0].split('/').pop());
  if (/\.(woff2?|ttf)$/.test(name)) {
    return '/font/libre-baskerville-variable.ttf';
  }

  return media.has(name)
    ? `/media/${encodeURIComponent(name)}`
    : `/missing/${encodeURIComponent(name)}`;
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });
let server;
try {
  const parser = await browser.newPage();
  const sanitized = await parser.evaluate(
    (html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc
        .querySelectorAll('script,iframe,object,embed,base,meta[http-equiv="refresh"]')
        .forEach((node) => node.remove());
      doc.querySelectorAll('*').forEach((element) => {
        [...element.attributes]
          .filter((attribute) => attribute.name.startsWith('on'))
          .forEach((attribute) => element.removeAttribute(attribute.name));
        if (element.hasAttribute('srcset')) {
          element.removeAttribute('srcset');
        }
        for (const attribute of ['href', 'src']) {
          const value = element.getAttribute(attribute);
          if (value && (value.includes('_files/') || value.startsWith('file:'))) {
            element.setAttribute(
              attribute,
              `/saved/${encodeURIComponent(decodeURIComponent(value.split('/').pop()))}`,
            );
          }
        }
      });

      return doc.documentElement.outerHTML;
    },
    await readFile(sourcePath, 'utf8'),
  );
  await parser.close();
  const html = sanitized.replace(/url\(([^)]+)\)/g, (_, value) => `url("${assetUrl(value)}")`);
  await writeFile(path.join(output, 'sanitized.html'), html);
  server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      if (url.pathname === '/') {
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.setHeader(
          'Content-Security-Policy',
          "script-src 'none'; object-src 'none'; frame-src 'none'",
        );
        response.end(html);

        return;
      }
      const name = path.basename(decodeURIComponent(url.pathname));
      let file;
      if (url.pathname.startsWith('/saved/')) {
        file = path.join(resourceDirectory, name);
      }
      if (url.pathname.startsWith('/media/')) {
        file = media.get(name);
      }
      if (url.pathname.startsWith('/font/')) {
        file = path.join(project, 'public/fonts', name);
      }
      if (!file) {
        missing.add(name);
        response.writeHead(404);
        response.end();

        return;
      }
      let bytes = await readFile(file);
      if (file.endsWith('.css') || name === 'css') {
        bytes = Buffer.from(
          bytes.toString().replace(/url\(([^)]+)\)/g, (_, value) => `url("${assetUrl(value)}")`),
        );
        response.setHeader('Content-Type', 'text/css');
      } else if (file.endsWith('.svg')) {
        response.setHeader('Content-Type', 'image/svg+xml');
      } else if (file.endsWith('.ttf')) {
        response.setHeader('Content-Type', 'font/ttf');
      }
      response.end(bytes);
    } catch {
      response.writeHead(404);
      response.end();
    }
  });
  await new Promise((resolve) => server.listen(3198, 'localhost', resolve));
  const page = await browser.newPage();
  await page.route('**/*', (route) =>
    new URL(route.request().url()).hostname === 'localhost' ? route.continue() : route.abort(),
  );
  const mainCopy = await page.evaluate(
    (source) => {
      const doc = new DOMParser().parseFromString(source, 'text/html');
      const main = doc.querySelector('[data-elementor-type="wp-page"]');
      const ornament = main.querySelector('[data-elementor-id="7988"] .elementor-divider svg');

      return {
        intro: [...main.querySelectorAll('.elementor-element-873d114 p')].map((e) =>
          e.innerHTML
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<[^>]*>/g, '')
            .replaceAll('&nbsp;', ' ')
            .trim(),
        ),
        ornament: ornament.outerHTML,
      };
    },
    await readFile(sourcePath, 'utf8'),
  );
  await mkdir(path.join(project, 'public/images/bar'), { recursive: true });
  await writeFile(path.join(project, 'public/images/bar/divider-ornament.svg'), mainCopy.ornament);
  await writeFile(path.join(output, 'intro.json'), JSON.stringify(mainCopy.intro, null, 2) + '\n');
  const snapshots = {};
  for (const [name, width, height] of [
    ['desktop', 1440, 1000],
    ['tablet', 768, 1024],
    ['mobile', 390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto('http://localhost:3198/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    snapshots[name] = await page.evaluate(() => {
      const main = document.querySelector('[data-elementor-type="wp-page"]');
      const measure = (e) => {
        const css = getComputedStyle(e);
        const r = e.getBoundingClientRect();

        return {
          id: e.dataset.id,
          tag: e.tagName,
          class: e.className,
          text: e.textContent.trim().slice(0, 110),
          x: r.x,
          y: r.y,
          width: r.width,
          height: r.height,
          padding: css.padding,
          margin: css.margin,
          font: css.font,
          color: css.color,
          letterSpacing: css.letterSpacing,
          textAlign: css.textAlign,
          background: css.backgroundColor,
          backgroundImage: css.backgroundImage,
          display: css.display,
          position: css.position,
          gap: css.gap,
        };
      };

      return {
        viewport: { width: innerWidth, height: innerHeight },
        priceAncestors: (() => {
          const nodes = [];
          let e = main.querySelector('.elementor-price-list-item');
          while (e && e !== main) {
            nodes.push(measure(e));
            e = e.parentElement;
          }

          return nodes;
        })(),
        dividers: [...main.querySelectorAll('[data-elementor-id="7988"] .elementor-divider')]
          .slice(0, 3)
          .map(measure),
        featureChildren: [
          ...main.querySelectorAll('[data-elementor-id="8006"] .elementor-widget-text-editor p'),
        ].map(measure),
        sections: [...main.querySelectorAll('section.elementor-section')]
          .filter(
            (e) =>
              !e.closest(
                '[data-elementor-id="7988"],[data-elementor-id="7991"],[data-elementor-id="7984"]',
              ),
          )
          .map(measure),
        headings: [...main.querySelectorAll('h1,h2,h3')].map(measure),
        samples: [
          ...main.querySelectorAll(
            '.elementor-price-list-header,.elementor-price-list-title,.elementor-price-list-price,.elementor-price-list-description,.elementor-price-list-item,.elementor-price-list-text',
          ),
        ]
          .slice(0, 24)
          .map(measure),
        intro: [
          ...main.querySelectorAll('.elementor-element-873d114,.elementor-element-873d114 p'),
        ].map(measure),
        featureCopy: [
          ...main.querySelectorAll(
            '[data-elementor-id="8006"] .elementor-widget-text-editor,[data-elementor-id="8006"] .elementor-button',
          ),
        ].map(measure),
        offerContainers: [
          ...main.querySelectorAll(
            '[data-elementor-id="7988"],[data-elementor-id="7991"],[data-elementor-id="7984"]',
          ),
        ].map(measure),
      };
    });
    await page.screenshot({ path: path.join(output, `${name}-top.png`) });
    for (const [label, selector] of [
      ['features', '[data-elementor-id="8006"]'],
      ['cocktails', '[data-elementor-id="7988"]'],
      ['wine', '[data-elementor-id="7991"]'],
      ['drinks', '[data-elementor-id="7984"]'],
    ]) {
      const target = page.locator(selector).first();
      const top = await target.evaluate((e) => e.getBoundingClientRect().top + scrollY);
      await page.evaluate((top) => scrollTo(0, top), top);
      await page.screenshot({ path: path.join(output, `${name}-${label}.png`) });
    }
  }
  await writeFile(
    path.join(output, 'measurements.json'),
    JSON.stringify(snapshots, null, 2) + '\n',
  );
  await writeFile(
    path.join(output, 'source.json'),
    JSON.stringify(
      {
        source: sourcePath,
        resources: resourceDirectory,
        scriptsExecuted: false,
        missingAssets: [...missing],
      },
      null,
      2,
    ) + '\n',
  );
  console.log(
    'Saved reference inspected; missing images:',
    [...missing].filter((name) => /\.(webp|jpg|png)$/.test(name)),
  );
} finally {
  await browser.close();
  server?.close();
}
