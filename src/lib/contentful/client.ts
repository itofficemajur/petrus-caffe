import 'server-only';

import { z } from 'zod';

import { contentfulLocales, type Locale } from '@/i18n/routing';

import { getContentfulCacheOptions } from './cache-policy';

const environmentSchema = z.object({
  CONTENTFUL_SPACE_ID: z.string().trim().min(1),
  CONTENTFUL_ENVIRONMENT: z.string().trim().min(1).default('stage'),
  CONTENTFUL_DELIVERY_TOKEN: z.string().trim().min(1),
});
// Delivery only. Draft preview must use a separate authenticated, uncached path.
export async function getContentfulEntries(
  contentType: string,
  locale: Locale,
  options: Record<string, string> = {},
): Promise<unknown> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Production CMS reads must use the build snapshot');
  }
  const parsed = environmentSchema.safeParse({
    ...process.env,
    CONTENTFUL_ENVIRONMENT:
      process.env.NODE_ENV === 'development'
        ? 'stage'
        : process.env.CONTENTFUL_ENVIRONMENT || process.env.CONTENTFUL_ENVIRONMENT_ID || 'stage',
  });
  if (!parsed.success) {
    throw new Error('Missing or invalid Contentful server configuration');
  }
  const env = parsed.data;
  const url = new URL(
    `https://cdn.contentful.com/spaces/${encodeURIComponent(env.CONTENTFUL_SPACE_ID)}/environments/${encodeURIComponent(env.CONTENTFUL_ENVIRONMENT)}/entries`,
  );
  url.search = new URLSearchParams({
    content_type: contentType,
    locale: contentfulLocales[locale],
    include: '2',
    ...options,
  }).toString();
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${env.CONTENTFUL_DELIVERY_TOKEN}` },
    ...getContentfulCacheOptions(),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Contentful request failed (${response.status})`);
  }

  // Validate with a content-type-specific Zod schema before rendering.
  return response.json();
}
