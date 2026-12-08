import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { ReservationsPage } from '@/components/reservations/reservations-page';
import content from '@/content/reservations.json';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';
import { createPageMetadata } from '@/lib/seo/page-metadata';

// Reject request-time data so this public page stays prerendered.
export const dynamic = 'error';

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const copy = content[locale];

  return createPageMetadata({
    locale,
    path: '/reservations',
    title: copy.title,
    description: copy.description,
  });
}

export default async function Reservations({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);

  return <ReservationsPage locale={locale} />;
}
