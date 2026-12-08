import 'server-only';

import { z } from 'zod';

import { contentfulLocales, type Locale } from '@/i18n/routing';

const environmentSchema = z.object({
  CONTENTFUL_SPACE_ID: z.string().trim().min(1),
  CONTENTFUL_ENVIRONMENT: z.string().trim().min(1).default('master'),
  CONTENTFUL_DELIVERY_TOKEN: z.string().trim().min(1),
});
// Delivery only. Draft preview must use a separate authenticated, uncached path.
export async function getContentfulEntries(contentType: string, locale: Locale): Promise<unknown> {
  const parsed = environmentSchema.safeParse(process.env);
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
  }).toString();
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${env.CONTENTFUL_DELIVERY_TOKEN}` },
    next: { revalidate: 300, tags: ['contentful'] },
  });
  if (!response.ok) {
    throw new Error(`Contentful request failed (${response.status})`);
  }

  // Validate with a content-type-specific Zod schema before rendering.
  return response.json();
}
