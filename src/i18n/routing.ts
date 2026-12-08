import { defineRouting } from 'next-intl/routing';

import { pathnames } from './pathnames';

export const routing = defineRouting({
  pathnames,
  locales: ['sr', 'en', 'hu', 'de', 'ru'],
  defaultLocale: 'sr',
  localePrefix: 'always',
  localeDetection: false,
  localeCookie: false,
});
export type Locale = (typeof routing.locales)[number];
export const localeLabels: Record<Locale, string> = {
  sr: 'Srpski',
  en: 'English',
  hu: 'Magyar',
  de: 'Deutsch',
  ru: 'Русский',
};
// These must match the locale codes configured in the Contentful environment.
export const contentfulLocales: Record<Locale, string> = {
  sr: 'sr',
  en: 'en',
  hu: 'hu',
  de: 'de',
  ru: 'ru',
};
