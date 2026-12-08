import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { Homepage } from '@/components/home/homepage';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';
import { createPageMetadata } from '@/lib/seo/page-metadata';

// Reject request-time data so this public page stays prerendered.
export const dynamic = 'error';

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const t = await getTranslations({ locale, namespace: 'Home' });

  return createPageMetadata({
    locale,
    path: '/',
    title: t('seoTitle'),
    description: t('seoDescription'),
  });
}

export default async function Home({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);

  return <Homepage locale={locale} />;
}
