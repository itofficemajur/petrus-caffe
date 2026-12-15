import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { GalleryPageContent } from '@/components/gallery/gallery-page';
import gallery from '@/content/gallery.json';
import { getPhotoDescription } from '@/content/photo-metadata';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';
import { createPageMetadata } from '@/lib/seo/page-metadata';

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const copy = gallery.copy[locale];

  return createPageMetadata({
    locale,
    path: '/gallery',
    title: copy.title,
    description: copy.description,
    image: {
      url: '/images/home/AMBIJENT-HP-2.webp',
      alt: getPhotoDescription('/images/home/AMBIJENT-HP-2.webp', locale),
      width: 1500,
      height: 1000,
    },
  });
}

export default async function GalleryPage({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);

  return <GalleryPageContent locale={locale} />;
}
