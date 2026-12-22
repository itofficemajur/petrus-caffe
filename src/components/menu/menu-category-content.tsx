import { useTranslations } from 'next-intl';

import { ContentWrapper } from '@/components/shared/content-wrapper';
import { Box, Heading, Link, type SystemStyleObject, Text } from '@/components/ui/chakra';
import { menuCategoryLayout, menuListProductIds } from '@/content/menu-layout';
import { Link as LocaleLink } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { getProductPresentation } from '@/lib/menu/product-presentation';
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
  const presentation = menuCategoryLayout[node.id];
  const priorityImageId = findFirstFeaturedImageId(node, locale);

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
      <MenuCategoryItems
        node={node}
        locale={locale}
        segments={segments}
        priorityImageId={priorityImageId}
      />
    </Box>
  );
}

function findFirstFeaturedImageId(node: MenuNode, locale: Locale): string | undefined {
  const presentation = menuCategoryLayout[node.id];
  const variant = presentation?.variant || 'feature';
  const items = node.items.filter((item) => item.slugs[locale] && item.titles[locale]);

  if (node.id === '7KjhmXYwW8AIzLxorBQBvv' && node.image) {
    const sharedPhotoItems = items
      .slice(0, 4)
      .filter((item) => getProductPresentation(item, variant) === 'feature');
    if (sharedPhotoItems.length > 0) {
      return node.id;
    }
  }

  for (const item of items) {
    if (item.kind === 'category') {
      const nested = findFirstFeaturedImageId(item, locale);
      if (nested) {
        return nested;
      }
      continue;
    }
    const itemVariant = menuListProductIds.has(item.id) ? 'list' : variant;
    if (item.image && getProductPresentation(item, itemVariant) === 'feature') {
      return item.id;
    }
  }

  return undefined;
}

function MenuCategoryItems({
  node,
  locale,
  segments,
  depth = 0,
  priorityImageId,
}: {
  node: MenuNode;
  locale: Locale;
  segments: string[];
  depth?: number;
  priorityImageId?: string;
}) {
  const t = useTranslations('Menu');
  const presentation = menuCategoryLayout[node.id];
  const variant = presentation?.variant || 'feature';
  const items = node.items.filter((item) => item.slugs[locale] && item.titles[locale]);
  const sharedPhotoItems =
    node.id === '7KjhmXYwW8AIzLxorBQBvv'
      ? items.slice(0, 4).filter((item) => getProductPresentation(item, variant) === 'feature')
      : [];
  const featuredItems = items.filter(
    (item) =>
      item.kind === 'product' &&
      Boolean(item.image) &&
      getProductPresentation(item, menuListProductIds.has(item.id) ? 'list' : variant) ===
        'feature',
  );

  return (
    <Box>
      {items.length === 0 && <Text sx={style.page.empty}>{t('empty')}</Text>}
      {items.map((item) => {
        if (sharedPhotoItems.some((shared) => shared.id === item.id)) {
          if (item.id !== sharedPhotoItems[0].id) {
            return null;
          }

          return (
            <Box key="shared-pancakes" sx={style.page.pancakes} data-component="menu-pancakes">
              {node.image && (
                <Box sx={style.page.pancakePhoto}>
                  <MenuProductImage
                    image={node.image}
                    title={node.titles[locale] || ''}
                    priority={priorityImageId === node.id}
                    fullWidth
                  />
                </Box>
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
                {presentation?.inlineCategories ? (
                  item.titles[locale]
                ) : (
                  <Link asChild sx={style.page.groupLink}>
                    <LocaleLink
                      prefetch={false}
                      href={{ pathname: '/menu/[...segments]', params: { segments: path } }}
                    >
                      {item.titles[locale]}
                    </LocaleLink>
                  </Link>
                )}
              </Heading>
              {item.descriptions[locale] && (
                <Text sx={style.page.description}>{item.descriptions[locale]}</Text>
              )}
              <MenuDivider flush />
              <MenuCategoryItems
                node={item}
                locale={locale}
                segments={path}
                depth={depth + 1}
                priorityImageId={priorityImageId}
              />
              {presentation?.inlineCategories && <MenuDivider flush />}
            </Box>
          );
        }
        const itemVariant = menuListProductIds.has(item.id) ? 'list' : variant;
        if (getProductPresentation(item, itemVariant) === 'list') {
          const index = items.indexOf(item);
          const isList = (candidate: MenuNode) =>
            candidate.kind === 'product' &&
            getProductPresentation(
              candidate,
              menuListProductIds.has(candidate.id) ? 'list' : variant,
            ) === 'list';
          if (index > 0 && isList(items[index - 1])) {
            return null;
          }
          const remaining = items.slice(index);
          const end = remaining.findIndex((candidate) => !isList(candidate));
          const listItems = end === -1 ? remaining : remaining.slice(0, end);

          return (
            <ContentWrapper key={item.id} variant="price-list">
              {listItems.map((dish) => (
                <MenuProductCard
                  key={dish.id}
                  item={dish}
                  locale={locale}
                  segments={segments}
                  variant="list"
                  headingLevel={depth === 0 ? 'h2' : 'h3'}
                />
              ))}
            </ContentWrapper>
          );
        }
        const sectionStart = presentation?.inlineCategories
          ? items
              .slice(0, items.indexOf(item))
              .findLastIndex((candidate) => candidate.kind === 'category')
          : -1;
        const sectionFeatures = featuredItems.filter(
          (feature) => items.indexOf(feature) > sectionStart,
        );
        const imageFirst = sectionFeatures.findIndex((feature) => feature.id === item.id) % 2 === 0;

        return (
          <MenuProductCard
            key={item.id}
            item={item}
            locale={locale}
            segments={segments}
            variant={itemVariant}
            imageFirst={imageFirst}
            headingLevel={depth === 0 ? 'h2' : 'h3'}
            priority={priorityImageId === item.id}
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
      padding: '20px 0 0 30px',
      '@media (max-width: 1199px)': { paddingInline: '0', fontSize: '26px' },
      '@media (max-width: 640px)': { fontSize: '24px', paddingInline: '0' },
    },
    description: {
      fontSize: '18px',
      padding: '12px 30px',
      lineHeight: '1.5',
      whiteSpace: 'pre-line',
      '@media (max-width: 640px)': { paddingInline: '0' },
    },
    pancakes: {
      padding: '20px 45px',
      '@media (max-width: 1199px)': { paddingInline: '0' },
      '@media (max-width: 640px)': { paddingInline: '0' },
    },
    pancakePhoto: { marginBottom: '35px' },
    pancakeCards: {
      display: 'grid',
      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      gap: '24px',
      '@media (max-width: 1199px)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
      '@media (max-width: 640px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
    },
    group: { marginBottom: '30px' },
    groupTitle: {
      fontFamily: 'inherit',
      fontSize: '30px',
      lineHeight: '1.2',
      fontWeight: '400',
      textTransform: 'uppercase',
      padding: '30px 30px 0',
      '@media (max-width: 640px)': { fontSize: '24px', paddingInline: '0' },
    },
    groupLink: { _hover: { color: 'shell.gold' } },
    empty: { padding: '20px' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
