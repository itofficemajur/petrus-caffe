import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { PrivacyPage } from '@/components/privacy/privacy-page';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';
import { createPageMetadata } from '@/lib/seo/page-metadata';

// Reject request-time data so this public page stays prerendered.
export const dynamic = 'error';

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const shell = await getTranslations({ locale, namespace: 'Shell' });
  const privacy = await getTranslations({ locale, namespace: 'Privacy' });

  return createPageMetadata({
    locale,
    path: '/privacy-policy',
    title: `${shell('privacy')} | Petrus Caffe`,
    description: privacy('seoDescription'),
  });
}

export default async function Privacy({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);

  return <PrivacyPage locale={locale} />;
}
