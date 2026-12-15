import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { Homepage } from '@/components/home/homepage';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';
import { createPageMetadata } from '@/lib/seo/page-metadata';

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const t = await getTranslations({ locale, namespace: 'Home' });

  return createPageMetadata({
    locale,
    path: '/',
    title: t('seoTitle'),
    description: t('seoDescription'),
    image: {
      url: '/images/home/petrus-slider-homepage-scaled-1.webp',
      alt: t('heroAlt'),
      width: 2560,
      height: 1707,
    },
  });
}

export default async function Home({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);

  return <Homepage locale={locale} />;
}
