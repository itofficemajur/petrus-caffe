import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { BreakfastContent } from '@/components/menu/breakfast-content';
import { MenuView } from '@/components/menu/menu-view';
import { siteConfig } from '@/config/site';
import { breakfastCategoryId } from '@/content/breakfast-layout';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { getPageLocale } from '@/i18n/server';
import { getMenu } from '@/lib/menu/menu.server';
import { findMenuPath, resolveMenu } from '@/lib/menu/types';
import { defaultSeoImage, menuJsonLd, ogLocales, serializeJsonLd } from '@/lib/seo/structured-data';

export { generateMenuStaticParams as generateStaticParams } from '@/lib/menu/static-params.server';

type Props = { params: Promise<{ locale: string; segments: string[] }> };
export const dynamicParams = false;
export const revalidate = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await getPageLocale(params);
  const { segments } = await params;
  const menu = await getMenu();
  const resolved = resolveMenu(menu.groups, segments, locale);
  if (!resolved?.node) {
    return { title: 'Petrus Caffe', robots: { index: false, follow: false } };
  }
  const ids = resolved.trail.map((node) => node.id);
  const t = await getTranslations({ locale, namespace: 'Menu' });
  const name = (resolved.node.titles[locale] ?? '').toLocaleLowerCase(locale);
  const title = name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);

  const image = resolved.node.image?.url || defaultSeoImage;
  const imageAlt = resolved.node.image?.alts?.[locale]?.trim() || title;
  const canonical = `${siteConfig.baseUrl}${getPathname({ locale, href: { pathname: '/menu/[...segments]', params: { segments } } })}`;
  const description = resolved.node.descriptions[locale]?.trim() || t('seoDescription', { title });

  return {
    openGraph: {
      type: 'website',
      title: t('seoTitle', { title }),
      description,
      url: canonical,
      locale: ogLocales[locale],
      images: [{ url: image, alt: imageAlt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('seoTitle', { title }),
      description,
      images: [{ url: image, alt: imageAlt }],
    },
    title: t('seoTitle', { title }),
    description: resolved.node.descriptions[locale]?.trim() || t('seoDescription', { title }),
    robots: {
      index: !resolved.node.noIndex && siteConfig.allowIndexing,
      follow: !resolved.node.noFollow,
    },
    alternates: {
      canonical: `${siteConfig.baseUrl}${getPathname({ locale, href: { pathname: '/menu/[...segments]', params: { segments } } })}`,
      languages: Object.fromEntries(
        routing.locales.flatMap((language) => {
          const path = findMenuPath(menu.groups, ids, language);

          return path
            ? [
                [
                  language,
                  `${siteConfig.baseUrl}${getPathname({ locale: language, href: { pathname: '/menu/[...segments]', params: { segments: path } } })}`,
                ],
              ]
            : [];
        }),
      ),
    },
  };
}

export default async function MenuEntryPage({ params }: Props) {
  const locale = await getPageLocale(params);
  setRequestLocale(locale);
  const { segments } = await params;
  const menu = await getMenu();
  if (menu.status === 'ready' && !resolveMenu(menu.groups, segments, locale)) {
    notFound();
  }

  const resolved = resolveMenu(menu.groups, segments, locale);
  const structuredData = resolved ? (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(menuJsonLd(resolved.trail, locale)) }}
    />
  ) : null;
  if (menu.status === 'ready' && resolved?.node?.id === breakfastCategoryId) {
    return (
      <>
        {structuredData}
        <BreakfastContent locale={locale} node={resolved.node} segments={segments} />
      </>
    );
  }

  return (
    <>
      {structuredData}
      <MenuView menu={menu} locale={locale} segments={segments} />
    </>
  );
}
