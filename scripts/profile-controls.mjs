import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { chromium } from '@playwright/test';

const baseUrl = process.env.TRANSFER_PROFILE_URL || 'http://localhost:3103';
const output = process.argv[2] || '/tmp/petrus-controls.json';
await mkdir(dirname(output), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
try {
  for (let run = 1; run <= 2; run += 1) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/sr/galerija`, { waitUntil: 'load' });
    let start = performance.now();
    await page.locator('[data-component="gallery-grid"] button').first().click();
    await page.getByRole('dialog').waitFor({ state: 'visible' });
    const galleryMs = performance.now() - start;
    await page.goto(`${baseUrl}/sr/rezervacije`, { waitUntil: 'load' });
    start = performance.now();
    await page.getByRole('button', { name: 'Izaberite datum', exact: true }).click();
    await page
      .locator('[data-scope="date-picker"][data-part="table-cell-trigger"][data-today]')
      .first()
      .waitFor({ state: 'visible' });
    const calendarMs = performance.now() - start;
    results.push({ run, galleryMs, calendarMs });
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(output, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
