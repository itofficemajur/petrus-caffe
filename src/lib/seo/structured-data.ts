import { menuEntryHref, restaurant, siteConfig } from '@/config/site';
import { getPathname } from '@/i18n/navigation';
import { type Locale, routing } from '@/i18n/routing';
import type { MenuNode } from '@/lib/menu/types';

export const defaultSeoImage = `${siteConfig.baseUrl}/images/home/HRANA-HP-1.webp`;
export const ogLocales = { sr: 'sr_RS', en: 'en_GB', hu: 'hu_HU', de: 'de_DE', ru: 'ru_RU' };

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function siteJsonLd() {
  const origin = siteConfig.baseUrl;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Restaurant',
        '@id': `${origin}/#restaurant`,
        name: restaurant.name,
        url: origin,
        image: defaultSeoImage,
        telephone: restaurant.phone,
        email: restaurant.email,
        address: {
          '@type': 'PostalAddress',
          streetAddress: restaurant.street,
          addressLocality: restaurant.city,
          addressCountry: 'RS',
        },
        sameAs: Object.values(restaurant.social),
        hasMenu: routing.locales.map(
          (locale) => `${origin}${getPathname({ locale, href: menuEntryHref })}`,
        ),
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        url: origin,
        name: restaurant.name,
        inLanguage: [...routing.locales],
        publisher: { '@id': `${origin}/#restaurant` },
      },
    ],
  };
}

export function menuJsonLd(trail: MenuNode[], locale: Locale) {
  const node = trail.at(-1);
  if (!node) {
    return [];
  }
  const urlFor = (nodes: MenuNode[]) =>
    `${siteConfig.baseUrl}${getPathname({
      locale,
      href: {
        pathname: '/menu/[...segments]',
        params: { segments: nodes.map((item) => item.slugs[locale]!) },
      },
    })}`;
  const url = urlFor(trail);

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.titles[locale],
        item: urlFor(trail.slice(0, index + 1)),
      })),
    },
    ...(node.kind === 'product'
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'MenuItem',
            '@id': `${url}#dish`,
            name: node.titles[locale],
            description: node.descriptions[locale],
            url,
            ...(node.image ? { image: node.image.url } : {}),
            ...(typeof node.price === 'number' && Number.isFinite(node.price)
              ? {
                  offers: {
                    '@type': 'Offer',
                    price: node.price,
                    priceCurrency: 'RSD',
                    url,
                    ...(typeof node.available === 'boolean'
                      ? {
                          availability: node.available
                            ? 'https://schema.org/InStock'
                            : 'https://schema.org/OutOfStock',
                        }
                      : {}),
                    seller: { '@id': `${siteConfig.baseUrl}/#restaurant` },
                  },
                }
              : {}),
          },
        ]
      : []),
  ];
}
