import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { BarContent } from '@/components/bar/bar-content';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';
import { getCatalog } from '@/lib/catalog/catalog.server';
import { createPageMetadata } from '@/lib/seo/page-metadata';

// Reject request-time data so this public page stays prerendered.
export const dynamic = 'error';

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const t = await getTranslations({ locale, namespace: 'Shell' });

  return createPageMetadata({ locale, path: '/bar', title: `${t('bar')} | Petrus Caffe` });
}

export default async function BarPage({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);
  const bar = await getCatalog().bar;

  return <BarContent locale={locale} bar={bar} />;
}
