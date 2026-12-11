import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

process.loadEnvFile('.env.local');
const directory = 'migration/product-image-display';
const progress = JSON.parse(await readFile(`${directory}/progress.json`, 'utf8'));
const url = new URL(
  `https://cdn.contentful.com/spaces/${process.env.CONTENTFUL_SPACE_ID}/environments/stage/entries`,
);
url.search = new URLSearchParams({
  content_type: 'product',
  locale: '*',
  limit: '1000',
  select: 'sys.id,fields.showImage',
});
const response = await fetch(url, {
  headers: { Authorization: `Bearer ${process.env.CONTENTFUL_DELIVERY_TOKEN}` },
});
assert(response.ok, `Delivery verification failed (${response.status})`);
const data = await response.json();
assert(Array.isArray(data.items));
assert.equal(data.items.length, data.total);
const entries = new Map(
  data.items.map((entry) => [entry.sys.id, entry.fields.showImage?.['en-US']]),
);
const published = Object.entries(progress).filter(([, entry]) => entry.published);
for (const [id, entry] of published) {
  assert.equal(typeof entries.get(id), 'boolean', `Missing published choice: ${id}`);
  assert.equal(entries.get(id), entry.showImage, `Published choice differs: ${id}`);
}
const report = {
  environment: 'stage',
  configuredProducts: Object.keys(progress).length,
  verifiedPublishedProducts: published.length,
  photoCards: published.filter(([, entry]) => entry.showImage).length,
  priceListItems: published.filter(([, entry]) => !entry.showImage).length,
  preservedDrafts: Object.values(progress).filter((entry) => !entry.published).length,
  verifiedAt: new Date().toISOString(),
};
await writeFile(`${directory}/verification.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
