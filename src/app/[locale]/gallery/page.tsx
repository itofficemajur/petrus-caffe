import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { GalleryPageContent } from '@/components/gallery/gallery-page';
import gallery from '@/content/gallery.json';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';
import { createPageMetadata } from '@/lib/seo/page-metadata';

// Reject request-time data so this public page stays prerendered.
export const dynamic = 'error';

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const copy = gallery.copy[locale];

  return createPageMetadata({
    locale,
    path: '/gallery',
    title: copy.title,
    description: copy.description,
  });
}

export default async function GalleryPage({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);

  return <GalleryPageContent locale={locale} />;
}
