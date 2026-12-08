import { mkdir, writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const baseUrl = process.env.SCROLL_PROFILE_URL || 'http://127.0.0.1:3105';
const output = 'test-results/scroll-profile';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  for (const mode of ['current', 'legacy-fixed-background']) {
    const page = await context.newPage();
    await page.goto(`${baseUrl}/sr`);
    await page.evaluate(() => document.fonts.ready);
    // Warm images and reveal animations before measuring steady-state scrolling.
    for (const section of await page
      .locator('[data-component="home-feature"], [data-component="reservation-banner"]')
      .all()) {
      await section.scrollIntoViewIfNeeded();
    }
    if (mode === 'legacy-fixed-background') {
      await page.addStyleTag({
        content: `[data-component="reservation-banner"] { background: url('/images/home/Rezervacije-bcg.webp') center / cover fixed !important; } [data-component="reservation-banner"] [data-slot="media"] { visibility: hidden !important; animation: none !important; }`,
      });
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(1000);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    const before = await cdp.send('Performance.getMetrics');
    await cdp.send('Tracing.start', {
      categories: 'devtools.timeline,disabled-by-default-devtools.timeline,cc',
      transferMode: 'ReturnAsStream',
    });
    const frames = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const intervals = [];
          let previous;
          let frame = 0;
          const distance = document.documentElement.scrollHeight - innerHeight;
          function step(time) {
            if (previous !== undefined) {
              intervals.push(time - previous);
            }
            previous = time;
            scrollTo({ top: (distance * frame) / 240, behavior: 'instant' });
            frame += 1;
            if (frame <= 240) {
              requestAnimationFrame(step);
            } else {
              resolve(intervals);
            }
          }
          requestAnimationFrame(step);
        }),
    );
    const after = await cdp.send('Performance.getMetrics');
    const completed = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
    await cdp.send('Tracing.end');
    const { stream } = await completed;
    let trace = '';
    while (true) {
      const chunk = await cdp.send('IO.read', { handle: stream });
      trace += chunk.data;
      if (chunk.eof) {
        break;
      }
    }
    await cdp.send('IO.close', { handle: stream });
    const events = JSON.parse(trace).traceEvents;
    const paints = events.filter((event) => event.name === 'Paint' && event.ph === 'X');
    const metrics = (list) =>
      Object.fromEntries(list.metrics.map((metric) => [metric.name, metric.value]));
    const start = metrics(before);
    const end = metrics(after);
    const result = {
      mode,
      paints: paints.length,
      paintTimeMs: Math.round(paints.reduce((sum, event) => sum + (event.dur || 0), 0) / 1000),
      layoutTimeMs: Math.round((end.LayoutDuration - start.LayoutDuration) * 1000),
      taskTimeMs: Math.round((end.TaskDuration - start.TaskDuration) * 1000),
      framesOver25ms: frames.filter((duration) => duration > 25).length,
      maxFrameMs: Math.round(Math.max(...frames)),
    };
    results.push(result);
    console.log(result);
    await writeFile(`${output}/${mode}.json`, trace);
    await page.close();
  }
  await writeFile(`${output}/summary.json`, JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
