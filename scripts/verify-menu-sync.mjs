import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

process.loadEnvFile('.env.local');
const root = 'migration/menu-sync';
const updates = JSON.parse(await readFile(`${root}/product-updates.json`, 'utf8'));
const progress = JSON.parse(await readFile(`${root}/products-progress.json`, 'utf8'));
const assets = JSON.parse(await readFile(`${root}/assets-published.json`, 'utf8'));
const categoryUpdates = JSON.parse(await readFile(`${root}/category-updates.json`, 'utf8'));
const endpoint = `https://cdn.contentful.com/spaces/${process.env.CONTENTFUL_SPACE_ID}/environments/stage/entries`;
const url = new URL(endpoint);
url.search = new URLSearchParams({
  content_type: 'menu',
  locale: '*',
  include: '10',
  limit: '1000',
});
const response = await fetch(url, {
  headers: { Authorization: `Bearer ${process.env.CONTENTFUL_DELIVERY_TOKEN}` },
});
assert(response.ok, `Delivery verification failed (${response.status})`);
const data = await response.json();
const entries = new Map(
  [...data.items, ...data.includes.Entry].map((entry) => [entry.sys.id, entry]),
);
const imageIds = new Set(data.includes.Asset.map((asset) => asset.sys.id));
for (const product of updates) {
  const id = progress[`${product.sourceGroup}:${product.key}`].id;
  const entry = entries.get(id);
  assert(entry, `Missing published product: ${product.key}`);
  for (const [field, value] of Object.entries(product.fields)) {
    assert.deepEqual(
      entry.fields[field],
      value,
      `Published field differs: ${product.key}.${field}`,
    );
  }
  if (product.imageUrl) {
    const assetId = assets[product.imageUrl].id;
    assert.equal(entry.fields.image['en-US'].sys.id, assetId, `Wrong photograph: ${product.key}`);
    assert(imageIds.has(assetId), `Unpublished photo: ${product.key}`);
  }
}
for (const category of categoryUpdates) {
  assert.deepEqual(
    entries.get(category.entryId)?.fields.menuItems,
    category.fields.menuItems,
    `Wrong category order: ${category.slug}`,
  );
}
const report = {
  verifiedAt: new Date().toISOString(),
  environment: 'stage',
  products: updates.length,
  categories: categoryUpdates.length,
  publishedPhotographs: Object.keys(assets).length,
  originalLocales: 5,
};
await writeFile(`${root}/verification.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
