'use client';

import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';

import { Box, Grid, Heading, Link, type SystemStyleObject, Text } from '@/components/ui/chakra';
import { Link as LocaleLink } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { resolveMenu } from '@/lib/menu/types';

import { MenuNavigation } from './menu-navigation';
import { useMenu } from './menu-provider';

export function MenuView({ segments = [] }: { segments?: string[] }) {
  const menu = useMenu();
  const locale = useLocale() as Locale;
  const t = useTranslations('Menu');
  const shell = useTranslations('Shell');
  const resolved = resolveMenu(menu.groups, segments, locale);
  const node = resolved?.node;

  return (
    <Grid sx={style.menu.layout}>
      <Box as="aside" sx={style.menu.sidebar}>
        <MenuNavigation />
      </Box>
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
            {node?.image && (
              <Box asChild sx={style.menu.image}>
                <Image
                  src={node.image.url}
                  alt={node.image.alt || node.titles[locale] || ''}
                  width={node.image.width}
                  height={node.image.height}
                  sizes="(max-width: 1199px) 90vw, 800px"
                />
              </Box>
            )}
            {node?.kind === 'product' && (
              <>
                {node.price !== undefined && (
                  <Text sx={style.menu.price}>
                    {new Intl.NumberFormat(locale, { style: 'currency', currency: 'RSD' }).format(
                      node.price,
                    )}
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
    </Grid>
  );
}

const style = {
  menu: {
    layout: {
      maxWidth: '1400px',
      margin: 'auto',
      padding: '48px 24px',
      gap: '48px',
      gridTemplateColumns: '260px minmax(0, 1fr)',
      '@media (max-width: 1199px)': { gridTemplateColumns: 'minmax(0, 1fr)', padding: '32px 20px' },
    },
    sidebar: {
      color: 'shell.text',
      background: 'shell.header',
      padding: '20px',
      alignSelf: 'start',
      '@media (max-width: 1199px)': { display: 'none' },
    },
    content: { minWidth: '0' },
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
    image: { width: '100%', maxHeight: '500px', objectFit: 'contain', marginBlock: '24px' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
