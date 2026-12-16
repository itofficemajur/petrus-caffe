import { mkdir, writeFile } from 'node:fs/promises';
import http from 'node:http';
import https from 'node:https';
import { dirname } from 'node:path';
import { gunzipSync } from 'node:zlib';

import { chromium } from '@playwright/test';

const baseUrl = process.env.TRANSFER_PROFILE_URL || 'http://localhost:3103';
const output = process.argv[2] || 'test-results/transfer-profile.json';
const waitMs = 15000;
const browserRoutes = (process.env.TRANSFER_PROFILE_ROUTES || '/sr').split(',');
const scrollWaitMs = Number(process.env.TRANSFER_SCROLL_WAIT_MS || 0);
const routes = ['/sr', '/sr/jelovnik/dorucak', '/sr/bar', '/sr/galerija'];
await mkdir(dirname(output), { recursive: true });

function readResponse(path, rsc = false, redirects = 0) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    if (rsc && !url.searchParams.has('_rsc')) {
      url.searchParams.set('_rsc', 'transfer-profile');
    }
    const request = (url.protocol === 'https:' ? https : http).get(
      url,
      {
        headers: { 'Accept-Encoding': 'gzip', ...(rsc ? { RSC: '1' } : {}) },
      },
      (response) => {
        if (
          response.statusCode >= 300 &&
          response.statusCode < 400 &&
          response.headers.location &&
          redirects < 5
        ) {
          response.resume();
          resolve(readResponse(response.headers.location, rsc, redirects + 1));

          return;
        }
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('error', reject);
        response.on('end', () => {
          const body = Buffer.concat(chunks);
          const encoding = response.headers['content-encoding'];
          const decoded = (encoding === 'gzip' ? gunzipSync(body) : body).toString();
          resolve({
            status: response.statusCode,
            encoding,
            bytes: body.length,
            decodedBytes: Buffer.byteLength(decoded),
            body: decoded,
          });
        });
      },
    );
    request.on('error', reject);
    request.setTimeout(60000, () => request.destroy(new Error('Response timeout')));
  });
}

const responses = [];
for (const path of routes) {
  const html = await readResponse(path);
  const rsc = await readResponse(path, true);
  if (html.status !== 200 || html.encoding !== 'gzip' || rsc.status !== 200) {
    throw new Error(
      `Unexpected response at ${path}: ${html.status}/${html.encoding}/${rsc.status}`,
    );
  }
  const prefix = `${dirname(output)}/${output
    .split('/')
    .at(-1)
    .replace(/\.json$/, '')}-${path.split('/').filter(Boolean).join('-')}`;
  await writeFile(`${prefix}.html`, html.body);
  await writeFile(`${prefix}.rsc`, rsc.body);
  responses.push({
    path,
    htmlGzipBytes: html.bytes,
    htmlDecodedBytes: html.decodedBytes,
    rscGzipBytes: rsc.bytes,
    rscDecodedBytes: rsc.decodedBytes,
  });
}

const browser = await chromium.launch({ channel: 'chrome' });
const sessions = [];
try {
  for (const browserPath of browserRoutes) {
    for (let run = 1; run <= 2; run += 1) {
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
      const requests = new Map();
      let phase = 'idle';
      const started = performance.now();
      cdp.on('Network.requestWillBeSent', (event) => {
        requests.set(event.requestId, {
          url: event.request.url,
          phase,
          elapsedMs: performance.now() - started,
          type: event.type,
          bytes: 0,
          finished: false,
        });
      });
      cdp.on('Network.loadingFinished', (event) => {
        const entry = requests.get(event.requestId);
        if (entry) {
          entry.bytes = event.encodedDataLength;
          entry.finished = true;
        }
      });
      cdp.on('Network.loadingFailed', (event) => {
        const entry = requests.get(event.requestId);
        if (entry) {
          entry.failure = event.errorText;
        }
      });
      await page.goto(`${baseUrl}${browserPath}`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForTimeout(waitMs);
      const entries = [...requests.values()].map((entry) => ({ ...entry }));
      const images = entries
        .filter((entry) => entry.type === 'Image')
        .map((entry) => ({
          ...entry,
          original: new URL(entry.url).searchParams.get('url') || new URL(entry.url).pathname,
        }));
      const session = {
        path: browserPath,
        run,
        requestCount: entries.length,
        transferBytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
        unfinished: entries.filter((entry) => !entry.finished),
        images,
        requests: entries,
      };
      sessions.push(session);
      await page.screenshot({
        path: `${dirname(output)}/${output
          .split('/')
          .at(-1)
          .replace(
            /\.json$/,
            '',
          )}-${browserPath === '/sr' ? 'home' : browserPath.split('/').filter(Boolean).join('-')}-${run}.png`,
      });
      if (scrollWaitMs) {
        phase = 'scroll';
        const slideshow = page.locator('[data-component="photo-slideshow"]').first();
        await slideshow.scrollIntoViewIfNeeded();
        await page.mouse.move(0, 0);
        await page.evaluate(() => {
          window.slideshowSamples = [];
          window.sampleSlideshow = true;
          const sample = () => {
            if (!window.sampleSlideshow) {
              return;
            }
            const root = document.querySelector('[data-component="photo-slideshow"]');
            const active = root?.querySelector('[data-active="true"] img');
            const box = root?.getBoundingClientRect();
            window.slideshowSamples.push({
              active: root?.querySelector('[data-active="true"]')?.getAttribute('data-index'),
              ready: Boolean(active?.complete && active?.naturalWidth > 0),
              width: box?.width,
              height: box?.height,
            });
            requestAnimationFrame(sample);
          };
          requestAnimationFrame(sample);
        });
        await page.waitForTimeout(scrollWaitMs);
        const samples = await page.evaluate(() => {
          window.sampleSlideshow = false;

          return window.slideshowSamples;
        });
        const additional = [...requests.values()].filter((entry) => entry.phase === 'scroll');
        session.scroll = {
          waitMs: scrollWaitMs,
          requestCount: additional.length,
          transferBytes: additional.reduce((sum, entry) => sum + entry.bytes, 0),
          images: additional.filter((entry) => entry.type === 'Image'),
          blankFrames: samples.filter((sample) => !sample.ready).length,
          sampledFrames: samples.length,
          dimensions: [...new Set(samples.map((sample) => `${sample.width}x${sample.height}`))],
        };
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}
const result = {
  baseUrl,
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  waitAfterLoadMs: waitMs,
  cacheDisabled: true,
  responses,
  sessions,
};
await writeFile(output, JSON.stringify(result, null, 2));
console.log(
  JSON.stringify(
    {
      responses,
      sessions: sessions.map((session) => ({
        path: session.path,
        run: session.run,
        requestCount: session.requestCount,
        transferBytes: session.transferBytes,
        unfinished: session.unfinished,
        imageRequests: session.images.length,
      })),
    },
    null,
    2,
  ),
);
