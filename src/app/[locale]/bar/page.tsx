import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { BarContent } from '@/components/bar/bar-content';
import { getPhotoDescription } from '@/content/photo-metadata';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';
import { getCatalog } from '@/lib/catalog/catalog.server';
import { createPageMetadata } from '@/lib/seo/page-metadata';

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const t = await getTranslations({ locale, namespace: 'Shell' });

  const bar = await getTranslations({ locale, namespace: 'Bar' });

  return createPageMetadata({
    locale,
    path: '/bar',
    title: `${t('bar')} | Petrus Caffe`,
    description: bar('seoDescription'),
    image: {
      url: '/images/home/BAR-HP-1.webp',
      alt: getPhotoDescription('/images/home/BAR-HP-1.webp', locale),
      width: 1500,
      height: 1000,
    },
  });
}

export default async function BarPage({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);
  const bar = await getCatalog().bar;

  return <BarContent locale={locale} bar={bar} />;
}
