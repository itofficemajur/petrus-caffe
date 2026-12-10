'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { LuGrid3X3, LuPanelsTopLeft } from 'react-icons/lu';

import {
  Box,
  Flex,
  Heading,
  Icon,
  IconButton,
  Link,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import { menuCategoryLayout, menuListProductIds } from '@/content/menu-layout';
import { Link as LocaleLink } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { MenuNode } from '@/lib/menu/types';

import { MenuDivider } from './menu-divider';
import { MenuProductCard } from './menu-product-card';
import { MenuProductImage } from './menu-product-image';

export function MenuCategoryContent({
  node,
  locale,
  segments,
}: {
  node: MenuNode;
  locale: Locale;
  segments: string[];
}) {
  const t = useTranslations('Menu');
  const presentation = menuCategoryLayout[node.id];
  const [grid, setGrid] = useState(false);

  return (
    <Box
      sx={presentation?.variant === 'list' ? style.page.listRoot : style.page.root}
      data-component="menu-category-page"
      data-category-id={node.id}
    >
      <Heading as="h1" sx={style.page.title}>
        {node.titles[locale]}
      </Heading>
      {node.descriptions[locale] && (
        <Text sx={style.page.description}>{node.descriptions[locale]}</Text>
      )}
      <MenuDivider flush />
      {presentation?.viewSwitch && (
        <Flex sx={style.page.toolbar} role="group" aria-label={t('view')}>
          <IconButton
            type="button"
            sx={style.page.viewButton}
            aria-label={t('listView')}
            aria-pressed={!grid}
            onClick={() => setGrid(false)}
          >
            <Icon asChild>
              <LuPanelsTopLeft />
            </Icon>
          </IconButton>
          <IconButton
            type="button"
            sx={style.page.viewButton}
            aria-label={t('gridView')}
            aria-pressed={grid}
            onClick={() => setGrid(true)}
          >
            <Icon asChild>
              <LuGrid3X3 />
            </Icon>
          </IconButton>
        </Flex>
      )}
      <MenuCategoryItems node={node} locale={locale} segments={segments} grid={grid} />
    </Box>
  );
}

function MenuCategoryItems({
  node,
  locale,
  segments,
  grid = false,
  depth = 0,
}: {
  node: MenuNode;
  locale: Locale;
  segments: string[];
  grid?: boolean;
  depth?: number;
}) {
  const t = useTranslations('Menu');
  const variant = menuCategoryLayout[node.id]?.variant || 'feature';
  const items = node.items.filter((item) => item.slugs[locale] && item.titles[locale]);
  const sharedPhotoItems = node.id === '7KjhmXYwW8AIzLxorBQBvv' ? items.slice(0, 4) : [];
  const featuredItems = items.filter(
    (item) =>
      item.kind === 'product' &&
      (item.menuPresentation
        ? item.menuPresentation !== 'list' && Boolean(item.image)
        : item.image || (variant === 'feature' && !menuListProductIds.has(item.id))),
  );

  return (
    <Box
      sx={variant === 'list' ? style.page.priceList : style.page.items}
      data-menu-view={grid ? 'grid' : 'list'}
    >
      {items.length === 0 && <Text sx={style.page.empty}>{t('empty')}</Text>}
      {items.map((item) => {
        if (sharedPhotoItems.some((shared) => shared.id === item.id)) {
          if (item.id !== sharedPhotoItems[0].id) {
            return null;
          }

          return (
            <Box key="shared-pancakes" sx={style.page.pancakes}>
              {node.image && (
                <MenuProductImage image={node.image} title={node.titles[locale] || ''} />
              )}
              <Box sx={style.page.pancakeCards}>
                {sharedPhotoItems.map((dish) => (
                  <MenuProductCard
                    key={dish.id}
                    item={dish}
                    locale={locale}
                    segments={segments}
                    compact
                    headingLevel={depth === 0 ? 'h2' : 'h3'}
                  />
                ))}
              </Box>
            </Box>
          );
        }

        if (item.kind === 'category') {
          const path = [...segments, item.slugs[locale]!];

          return (
            <Box
              as="section"
              key={item.id}
              sx={style.page.group}
              aria-labelledby={`menu-group-${item.id}`}
            >
              <Heading
                as={depth === 0 ? 'h2' : 'h3'}
                id={`menu-group-${item.id}`}
                sx={style.page.groupTitle}
              >
                <Link asChild sx={style.page.groupLink}>
                  <LocaleLink
                    href={{ pathname: '/menu/[...segments]', params: { segments: path } }}
                  >
                    {item.titles[locale]}
                  </LocaleLink>
                </Link>
              </Heading>
              {item.descriptions[locale] && (
                <Text sx={style.page.description}>{item.descriptions[locale]}</Text>
              )}
              <MenuDivider flush />
              <MenuCategoryItems node={item} locale={locale} segments={path} depth={depth + 1} />
            </Box>
          );
        }
        const itemVariant = menuListProductIds.has(item.id) ? 'list' : variant;
        const imageFirst = featuredItems.findIndex((feature) => feature.id === item.id) % 2 === 0;

        return (
          <MenuProductCard
            key={item.id}
            item={item}
            locale={locale}
            segments={segments}
            variant={itemVariant}
            imageFirst={imageFirst}
            headingLevel={depth === 0 ? 'h2' : 'h3'}
          />
        );
      })}
    </Box>
  );
}

const style = {
  page: {
    root: { minHeight: 'calc(100vh - 30px)', paddingBottom: '30px' },
    listRoot: { paddingBottom: '30px' },
    title: {
      fontFamily: 'inherit',
      fontSize: '30px',
      fontWeight: '400',
      textTransform: 'uppercase',
      lineHeight: '36px',
      padding: '20px 20px 0 50px',
      '@media (max-width: 1199px)': { paddingInline: '20px', fontSize: '26px' },
      '@media (max-width: 640px)': { fontSize: '24px', paddingInline: '10px' },
    },
    description: {
      fontSize: '18px',
      padding: '12px 50px',
      lineHeight: '1.5',
      whiteSpace: 'pre-line',
      '@media (max-width: 640px)': { paddingInline: '10px' },
    },
    items: {
      '&[data-menu-view="grid"]': {
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        padding: '20px',
        gap: '20px',
        '& > article': {
          display: 'flex',
          flexDirection: 'column',
          padding: '0',
          minHeight: '0',
          '& > button': { width: '100%', height: '220px' },
          '& > [data-placeholder]': { display: 'none' },
          '& > [data-slot="menu-card-copy"]': {
            width: '100%',
            flex: '1',
            margin: '0',
            minHeight: '0',
          },
        },
        '@media (max-width: 1024px)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
        '@media (max-width: 640px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
      },
    },
    pancakes: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      alignItems: 'center',
      padding: '20px',
      '@media (max-width: 640px)': { gridTemplateColumns: '1fr' },
    },
    pancakeCards: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      '@media (max-width: 900px)': { gridTemplateColumns: '1fr' },
    },
    priceList: { padding: '30px 11% 0', '@media (max-width: 640px)': { padding: '30px 20px 0' } },
    toolbar: {
      justifyContent: 'flex-end',
      alignItems: 'center',
      gap: '28px',
      padding: '12px 20px 22px',
    },
    viewButton: {
      display: 'inline-flex',
      width: '44px',
      height: '44px',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '22px',
      color: 'shell.gold',
      opacity: '0.65',
      '&[aria-pressed="true"]': { opacity: '1' },
      _hover: { color: 'shell.hover' },
    },
    group: { marginBottom: '30px' },
    groupTitle: {
      fontFamily: 'inherit',
      fontSize: '30px',
      lineHeight: '1.2',
      fontWeight: '400',
      textTransform: 'uppercase',
      padding: '30px 50px 0',
      '@media (max-width: 640px)': { fontSize: '24px', paddingInline: '10px' },
    },
    groupLink: { _hover: { color: 'shell.gold' } },
    empty: { padding: '20px' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
