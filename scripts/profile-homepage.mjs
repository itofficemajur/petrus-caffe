import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { chromium } from '@playwright/test';

const baseUrl = process.env.TRANSFER_PROFILE_URL || 'http://localhost:3103';
const output = process.argv[2] || '/tmp/petrus-homepage-profile.json';
await mkdir(dirname(output), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
try {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 1000 },
  ]) {
    for (let run = 1; run <= 2; run += 1) {
      if (process.env.PROFILE_DESKTOP_ONLY === '1' && viewport.width < 1200) {
        continue;
      }
      const mobile = viewport.width < 1200;
      const context = await browser.newContext({
        viewport,
        deviceScaleFactor: 2,
        isMobile: mobile,
        hasTouch: mobile,
      });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      const requests = new Map();
      let phase = 'idle';
      cdp.on('Network.requestWillBeSent', (event) =>
        requests.set(event.requestId, {
          url: event.request.url,
          type: event.type,
          phase,
          bytes: 0,
          finished: false,
          headers: {
            rsc: event.request.headers.RSC,
            prefetch: event.request.headers['Next-Router-Prefetch'],
            purpose: event.request.headers.Purpose,
          },
        }),
      );
      cdp.on('Network.loadingFinished', (event) => {
        const request = requests.get(event.requestId);
        if (request) {
          request.bytes = event.encodedDataLength;
          request.finished = true;
        }
      });
      cdp.on('Network.loadingFailed', (event) => {
        const request = requests.get(event.requestId);
        if (request) {
          request.failure = event.errorText;
        }
      });
      await page.goto(`${baseUrl}/sr`, { waitUntil: 'load' });
      await page.waitForTimeout(15000);
      const idle = [...requests.values()].map((request) => ({ ...request }));
      let drawerMs;
      if (mobile) {
        phase = 'drawer';
        const start = performance.now();
        await page.locator('[data-drawer-kind="food"]').click();
        await page
          .locator('[data-component="mobile-drawer"] a[href="/sr/jelovnik/dorucak"]')
          .waitFor({ state: 'visible' });
        drawerMs = performance.now() - start;
      }
      phase = 'menu-click';
      const start = performance.now();
      const link = mobile
        ? page.locator('[data-component="mobile-drawer"] a[href="/sr/jelovnik/dorucak"]')
        : page.locator('header a[href="/sr/jelovnik/dorucak"]');
      await link.click();
      await page.locator('[data-component="breakfast-page"]').waitFor({ state: 'visible' });
      await page.locator('[data-component="breakfast-page"] h1').waitFor({ state: 'visible' });
      await page.waitForFunction(() =>
        document.querySelector('[data-component="breakfast-page"]')?.textContent.includes('RSD'),
      );
      const menuUsableMs = performance.now() - start;
      await page.waitForTimeout(2000);
      const all = [...requests.values()];
      const summarize = (entries) => ({
        count: entries.length,
        bytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
      });
      results.push({
        viewport,
        run,
        idle: {
          ...summarize(idle),
          fonts: summarize(idle.filter((r) => r.type === 'Font')),
          scripts: summarize(idle.filter((r) => r.type === 'Script')),
          menuPrefetch: summarize(
            idle.filter((r) => new URL(r.url).pathname.includes('/jelovnik')),
          ),
        },
        drawerMs,
        menuUsableMs,
        click: summarize(all.filter((r) => r.phase === 'menu-click')),
        requests: all,
      });
      await context.close();
    }
  }
} finally {
  await browser.close();
}
await writeFile(
  output,
  JSON.stringify(
    { waitAfterLoadMs: 15000, deviceScaleFactor: 2, cacheDisabled: true, results },
    null,
    2,
  ),
);
console.log(
  JSON.stringify(
    results.map((result) => ({
      viewport: result.viewport,
      run: result.run,
      idle: result.idle,
      drawerMs: result.drawerMs,
      menuUsableMs: result.menuUsableMs,
      click: result.click,
    })),
    null,
    2,
  ),
);
