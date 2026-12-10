import { setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';

import { MenuLayout } from '@/components/menu/menu-layout';
import { getPageLocale } from '@/i18n/server';

export default async function MenuRouteLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);

  return <MenuLayout>{children}</MenuLayout>;
}
