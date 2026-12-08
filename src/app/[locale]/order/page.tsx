import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PendingPage } from '@/components/shared/pending-page';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';
import { createPageMetadata } from '@/lib/seo/page-metadata';

// Reject request-time data so this public page stays prerendered.
export const dynamic = 'error';

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const t = await getTranslations({ locale, namespace: 'Shell' });

  return createPageMetadata({ locale, path: '/order', title: `${t('order')} | Petrus Caffe` });
}

export default async function OrderPage({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Shell' });

  return <PendingPage title={t('order')} />;
}
