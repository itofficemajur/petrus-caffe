import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Suspense } from 'react';

import MenuLoading from '@/components/menu/menu-loading';
import { MenuView } from '@/components/menu/menu-view';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';
import { createPageMetadata } from '@/lib/seo/page-metadata';

// Reject request-time data so this public page stays prerendered.
export const dynamic = 'error';

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const t = await getTranslations({ locale, namespace: 'Shell' });

  return createPageMetadata({ locale, path: '/menu', title: `${t('food')} | Petrus Caffe` });
}

export default async function MenuPage({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);

  return (
    <Suspense fallback={<MenuLoading />}>
      <MenuView />
    </Suspense>
  );
}
