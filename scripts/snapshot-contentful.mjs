import { mkdir, rm, writeFile } from 'node:fs/promises';

import nextEnv from '@next/env';

nextEnv.loadEnvConfig(process.cwd(), false);
const directory = '.contentful-build';
// Remove previous output before any request: failed builds cannot reuse stale CMS data.
await rm(directory, { recursive: true, force: true });
const environment =
  process.env.CONTENTFUL_ENVIRONMENT || process.env.CONTENTFUL_ENVIRONMENT_ID || 'stage';
const expected = process.env.VERCEL_ENV === 'production' ? 'master' : 'stage';
if (process.env.VERCEL_ENV && environment !== expected) {
  throw new Error(`This deployment requires the Contentful ${expected} environment`);
}
if (!process.env.CONTENTFUL_SPACE_ID || !process.env.CONTENTFUL_DELIVERY_TOKEN) {
  throw new Error('Missing Contentful build configuration');
}
// Allow Delivery CDN propagation before taking the deployment snapshot.
const delay = Number(process.env.CONTENTFUL_BUILD_DELAY_SECONDS || 30);
if (!Number.isFinite(delay) || delay < 0 || delay > 300) {
  throw new Error('CONTENTFUL_BUILD_DELAY_SECONDS must be between 0 and 300');
}
await new Promise((resolve) => setTimeout(resolve, delay * 1000));
async function collection(type) {
  const items = [];
  const entries = new Map();
  const assets = new Map();
  let total;
  do {
    const url = new URL(
      `https://cdn.contentful.com/spaces/${encodeURIComponent(process.env.CONTENTFUL_SPACE_ID)}/environments/${encodeURIComponent(environment)}/entries`,
    );
    url.search = new URLSearchParams({
      content_type: type,
      'fields.active': 'true',
      include: '1',
      limit: '1000',
      skip: String(items.length),
      locale: '*',
    });
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${process.env.CONTENTFUL_DELIVERY_TOKEN}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
      throw new Error(`Contentful ${type} build request failed (${response.status})`);
    }
    const data = await response.json();
    if (
      !Number.isInteger(data.total) ||
      !Array.isArray(data.items) ||
      (data.total > items.length && data.items.length === 0)
    ) {
      throw new Error(`Invalid Contentful ${type} collection`);
    }
    total = data.total;
    items.push(...data.items);
    for (const entry of data.includes?.Entry || []) {
      entries.set(entry.sys.id, entry);
    }
    for (const asset of data.includes?.Asset || []) {
      assets.set(asset.sys.id, asset);
    }
  } while (items.length < total);

  return { total, items, includes: { Entry: [...entries.values()], Asset: [...assets.values()] } };
}
// Fetch collections rather than relying on Contentful's maximum include depth.
const collections = Object.fromEntries(
  await Promise.all(
    ['menu', 'bar', 'category', 'product', 'drinkGroup', 'drink'].map(async (type) => [
      type,
      await collection(type),
    ]),
  ),
);
const entries = ['menu', 'bar'].map((type) => {
  const root = collections[type];
  if (root.total !== 1 || root.items.length !== 1) {
    throw new Error(`Expected exactly one active published ${type}`);
  }
  const children = (type === 'menu' ? ['category', 'product'] : ['drinkGroup', 'drink']).map(
    (key) => collections[key],
  );
  root.includes.Entry = [...root.includes.Entry, ...children.flatMap((child) => child.items)];
  root.includes.Asset = [
    ...root.includes.Asset,
    ...children.flatMap((child) => child.includes.Asset),
  ];

  return [type, root];
});
await mkdir(directory, { recursive: true });
// Model-specific Zod mappers validate this input before any page is generated.
await writeFile(
  `${directory}/content.json`,
  JSON.stringify({
    environment,
    space: process.env.CONTENTFUL_SPACE_ID,
    generatedAt: new Date().toISOString(),
    ...Object.fromEntries(entries),
  }),
);
console.log(`Fresh Contentful ${environment} snapshot fetched (menu and bar)`);
