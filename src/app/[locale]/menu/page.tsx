import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';

import { menuEntryHref } from '@/config/site';
import { getPathname } from '@/i18n/navigation';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';

export function generateMetadata(): Metadata {
  return { robots: { index: false, follow: true } };
}

export default async function MenuPage({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  permanentRedirect(getPathname({ locale, href: menuEntryHref }));
}
