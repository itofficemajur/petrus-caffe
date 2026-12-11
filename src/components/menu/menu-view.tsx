'use client';

import { useLocale, useTranslations } from 'next-intl';

import { Box, Heading, Link, type SystemStyleObject, Text } from '@/components/ui/chakra';
import { Link as LocaleLink } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { resolveMenu } from '@/lib/menu/types';

import { MenuCategoryContent } from './menu-category-content';
import { MenuProductImage } from './menu-product-image';
import { useMenu } from './menu-provider';

export function MenuView({ segments = [] }: { segments?: string[] }) {
  const menu = useMenu();
  const locale = useLocale() as Locale;
  const t = useTranslations('Menu');
  const shell = useTranslations('Shell');
  const resolved = resolveMenu(menu.groups, segments, locale);
  const node = resolved?.node;

  if (menu.status === 'ready' && node?.kind === 'category') {
    return <MenuCategoryContent key={node.id} node={node} locale={locale} segments={segments} />;
  }

  return (
    <Box as="section" sx={style.menu.content}>
      <Heading as="h1" sx={style.menu.title}>
        {node?.titles[locale] ?? shell('food')}
      </Heading>
      {menu.status !== 'ready' ? (
        <Text role="status">{t(menu.status)}</Text>
      ) : !resolved ? (
        <Text>{t('notFound')}</Text>
      ) : (
        <>
          {node?.descriptions[locale] && (
            <Text sx={style.menu.description}>{node.descriptions[locale]}</Text>
          )}
          {node?.image && node.showImage !== false && (
            <MenuProductImage image={node.image} title={node.titles[locale] || ''} priority />
          )}
          {node?.kind === 'product' && (
            <>
              {node.price !== undefined && (
                <Text sx={style.menu.price}>
                  {node.priceAlternative !== undefined &&
                    `${new Intl.NumberFormat(locale).format(node.price)} / `}
                  {new Intl.NumberFormat(locale, {
                    style: 'currency',
                    currency: 'RSD',
                    maximumFractionDigits: 0,
                  }).format(node.priceAlternative ?? node.price)}
                </Text>
              )}
              {node.available === false && <Text>{t('unavailable')}</Text>}
            </>
          )}
          {resolved.items.length === 0 && node?.kind !== 'product' && <Text>{t('empty')}</Text>}
          {resolved.items
            .filter((item) => item.slugs[locale] && item.titles[locale])
            .map((item) => (
              <Box key={item.id} sx={style.menu.card}>
                <Heading as="h2" sx={style.menu.itemTitle}>
                  <Link asChild sx={style.menu.link}>
                    <LocaleLink
                      href={{
                        pathname: '/menu/[...segments]',
                        params: { segments: [...segments, item.slugs[locale]!] },
                      }}
                    >
                      {item.titles[locale]}
                    </LocaleLink>
                  </Link>
                </Heading>
                {item.descriptions[locale] && (
                  <Text sx={style.menu.description}>{item.descriptions[locale]}</Text>
                )}
                {item.kind === 'product' && item.price !== undefined && (
                  <Text sx={style.menu.price}>
                    {new Intl.NumberFormat(locale, { style: 'currency', currency: 'RSD' }).format(
                      item.price,
                    )}
                  </Text>
                )}
                {item.available === false && <Text>{t('unavailable')}</Text>}
              </Box>
            ))}
        </>
      )}
    </Box>
  );
}

const style = {
  menu: {
    content: { minWidth: '0', padding: '32px' },
    title: {
      fontFamily: 'heading',
      fontSize: '30px',
      marginBottom: '32px',
      overflowWrap: 'anywhere',
    },
    card: { paddingBlock: '24px', borderBottom: '1px solid', borderColor: 'shell.gold' },
    itemTitle: { fontSize: '20px', fontFamily: 'heading' },
    link: { _hover: { color: 'shell.gold' } },
    description: { marginTop: '12px', whiteSpace: 'pre-line' },
    price: { marginTop: '12px', fontWeight: 'bold' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
