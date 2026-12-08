import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';

import { ContactPage } from '@/components/contact/contact-page';
import content from '@/content/contact.json';
import { getPageLocale, type LocalePageProps } from '@/i18n/server';
import { createPageMetadata } from '@/lib/seo/page-metadata';

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const copy = content[locale];

  return createPageMetadata({
    locale,
    path: '/contact',
    title: copy.title,
    description: copy.description,
  });
}

export default async function Contact({ params }: LocalePageProps) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);

  return <ContactPage locale={locale} />;
}
