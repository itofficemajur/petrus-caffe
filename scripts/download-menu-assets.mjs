import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { chromium } from '@playwright/test';

const root = 'migration/menu-sync';
const plan = JSON.parse(await readFile(`${root}/plan.json`, 'utf8'));
const sources = [
  ...new Map(
    plan
      .filter((item) => item.image)
      .map((item) => [item.image.url, { url: item.image.url, title: item.title }]),
  ).values(),
];
sources.push({
  url: 'https://petruscaffe.com/wp-content/uploads/2025/02/Petrus-Palacinke-Nove-e1739670741409.png',
  title: 'Palačinke',
});
await mkdir(`${root}/assets`, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext();
const manifest = [];
try {
  for (let offset = 0; offset < sources.length; offset += 4) {
    const results = await Promise.all(
      sources.slice(offset, offset + 4).map(async (source) => {
        const filename =
          createHash('sha256').update(source.url).digest('hex').slice(0, 12) +
          path.extname(new URL(source.url).pathname);
        const file = path.resolve(root, 'assets', filename);
        let bytes;
        try {
          bytes = await readFile(file);
        } catch {
          const response = await context.request.get(source.url, { timeout: 90000 });
          if (!response.ok() || !response.headers()['content-type']?.startsWith('image/')) {
            throw new Error(`Invalid source image: ${source.url}`);
          }
          bytes = await response.body();
          await writeFile(file, bytes);
        }

        return { ...source, file, bytes: bytes.length };
      }),
    );
    manifest.push(...results);
    await writeFile(`${root}/asset-manifest.json`, JSON.stringify(manifest, null, 2) + '\n');
    console.log(`Downloaded ${manifest.length}/${sources.length} original menu photographs.`);
  }
} finally {
  await browser.close();
}
