import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { chromium } from '@playwright/test';

const baseUrl = process.env.IMAGE_PROFILE_URL || 'http://localhost:3103';
const output = process.argv[2] || 'test-results/image-performance.json';
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const results = [];
  for (const path of ['/sr', '/sr/bar']) {
    for (let run = 1; run <= 2; run++) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 80,
        downloadThroughput: 200000,
        uploadThroughput: 100000,
      });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await page.addInitScript(() => {
        window.photoLcp = null;
        new PerformanceObserver((list) => {
          const e = list.getEntries().at(-1);
          window.photoLcp = { ms: e.startTime, url: e.url };
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      });
      await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(8000);
      results.push({
        path,
        run,
        ...(await page.evaluate(() => ({
          lcp: window.photoLcp,
          images: performance
            .getEntriesByType('resource')
            .filter((e) => e.initiatorType === 'img')
            .map((e) => ({ url: e.name, bytes: e.transferSize })),
        }))),
      });
      await context.close();
    }
  }
  await browser.close();
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(results, null, 2));
  console.log(
    results.map((x) => ({
      path: x.path,
      run: x.run,
      lcp: x.lcp,
      images: x.images.length,
      bytes: x.images.reduce((s, i) => s + i.bytes, 0),
    })),
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
