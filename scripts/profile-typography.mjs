import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { chromium } from '@playwright/test';

const baseUrl = process.env.TRANSFER_PROFILE_URL || 'http://localhost:3103';
const output = process.argv[2] || '/tmp/petrus-typography.json';
await mkdir(dirname(output), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
try {
  for (const locale of ['sr', 'en', 'hu', 'de', 'ru']) {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({
        viewport: { width, height: width === 390 ? 844 : 1000 },
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      await page.goto(`${baseUrl}/${locale}`, { waitUntil: 'load' });
      await page.locator('header a[hreflang="en"]').waitFor({ state: 'attached' });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      const text = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll('header a, main h1, main h2, main p, footer h2, footer a'),
        )
          .filter((node) => node.textContent.trim())
          .map((node) => {
            const style = getComputedStyle(node);
            const box = node.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(node);
            const round = (value) => Math.round(value * 1000) / 1000;

            return {
              tag: node.tagName,
              text: node.textContent.trim(),
              weight: style.fontWeight,
              family: style.fontFamily,
              box: [box.x, box.y, box.width, box.height].map(round),
              lines: Array.from(range.getClientRects()).map((rect) =>
                [rect.x, rect.y, rect.width, rect.height].map(round),
              ),
            };
          }),
      );
      const cdp = await context.newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument');
      const { nodeId } = await cdp.send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: 'main h2',
      });
      const fonts = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      results.push({ locale, width, text, renderedHeadingFonts: fonts.fonts });
      await page.screenshot({
        path: `${output.replace(/\.json$/, '')}-${locale}-${width}.png`,
        fullPage: true,
      });
      await context.close();
    }
  }
} finally {
  await browser.close();
}
await writeFile(output, JSON.stringify(results, null, 2));
console.log(
  JSON.stringify(
    results.map(({ locale, width, text, renderedHeadingFonts }) => ({
      locale,
      width,
      textRuns: text.length,
      renderedHeadingFonts,
    })),
    null,
    2,
  ),
);
