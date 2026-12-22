import { useTranslations } from 'next-intl';

import {
  Box,
  Flex,
  Grid,
  Heading,
  Link,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import { Link as LocaleLink } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { getProductPresentation } from '@/lib/menu/product-presentation';
import type { MenuNode } from '@/lib/menu/types';

import { MenuDivider } from './menu-divider';
import { MenuProductImage } from './menu-product-image';

export function MenuProductCard({
  item,
  locale,
  segments,
  variant = 'feature',
  imageFirst = true,
  headingLevel = 'h2',
  compact = false,
  priority = false,
}: {
  item: MenuNode;
  locale: Locale;
  segments: string[];
  variant?: 'feature' | 'list';
  imageFirst?: boolean;
  headingLevel?: 'h2' | 'h3';
  compact?: boolean;
  priority?: boolean;
}) {
  const t = useTranslations('Menu');
  const presentation = getProductPresentation(item, variant);
  const featured = presentation !== 'list';
  const compactLayout = compact || Boolean(item.menuPresentation && !item.image);
  const title = item.titles[locale];
  const parts =
    item.price === undefined
      ? []
      : new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: 'RSD',
          maximumFractionDigits: 0,
        }).formatToParts(item.price);
  const price = item.price !== undefined && (
    <Text sx={featured ? style.feature.price : style.dish.price}>
      {item.priceAlternative !== undefined && (
        <Text as="span" sx={featured ? style.dish.amount : style.dish.listAmount}>
          {new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(item.price!)} /{' '}
        </Text>
      )}
      {(item.priceAlternative === undefined
        ? parts
        : new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: 'RSD',
            maximumFractionDigits: 0,
          }).formatToParts(item.priceAlternative)
      ).map((part, index) => (
        <Text
          as="span"
          key={`${index}-${part.type}`}
          sx={
            part.type === 'literal' && !featured
              ? style.dish.listSpacing
              : part.type === 'currency'
                ? featured
                  ? style.dish.currency
                  : style.dish.listCurrency
                : featured
                  ? style.dish.amount
                  : style.dish.listAmount
          }
        >
          {part.value}
        </Text>
      ))}
    </Text>
  );
  const heading = (
    <Heading
      as={headingLevel}
      sx={compact ? style.shared.title : featured ? style.feature.title : style.dish.title}
    >
      <Link asChild sx={style.dish.link}>
        <LocaleLink
          prefetch={false}
          href={{
            pathname: '/menu/[...segments]',
            params: { segments: [...segments, item.slugs[locale]!] },
          }}
        >
          {title}
        </LocaleLink>
      </Link>
    </Heading>
  );
  const description = item.descriptions[locale] && (
    <Text
      sx={
        compact
          ? style.shared.description
          : featured
            ? style.feature.description
            : style.dish.description
      }
    >
      {item.descriptions[locale]}
    </Text>
  );
  const unavailable = item.available === false && (
    <Text sx={style.dish.unavailable}>{t('unavailable')}</Text>
  );

  if (item.id === '3ZheGRBfyM0uWHRtvjP7t9') {
    return (
      <Box as="article" data-component="menu-artisan-cakes">
        <Box sx={style.artisan.content}>
          <Heading as={headingLevel} sx={style.artisan.title}>
            <Link asChild sx={style.dish.link}>
              <LocaleLink
                prefetch={false}
                href={{
                  pathname: '/menu/[...segments]',
                  params: { segments: [...segments, item.slugs[locale]!] },
                }}
              >
                {title}
              </LocaleLink>
            </Link>
          </Heading>
          {item.descriptions[locale] && (
            <Text sx={style.artisan.description}>{item.descriptions[locale]}</Text>
          )}
          {unavailable}
        </Box>
        <MenuDivider flush />
        {item.image && featured && (
          <Box sx={style.artisan.photo}>
            <MenuProductImage
              image={item.image}
              title={title || ''}
              priority={priority}
              fullWidth
            />
          </Box>
        )}
      </Box>
    );
  }

  if (presentation === 'notice' && !item.image) {
    return (
      <Box as="article" data-component="menu-notice">
        <Box sx={style.notice.content}>
          <Heading as={headingLevel} sx={style.notice.title}>
            {title}
          </Heading>
          {item.descriptions[locale]?.split(/\n\s*\n/).map((paragraph, index) => (
            <Text key={index} sx={index === 0 ? style.notice.lead : style.notice.details}>
              {paragraph}
            </Text>
          ))}
        </Box>
        <MenuDivider flush />
      </Box>
    );
  }

  if (!featured) {
    return (
      <Box
        as="article"
        sx={style.dish.root}
        data-component="menu-price-item"
        data-has-description={Boolean(item.descriptions[locale])}
      >
        <Flex sx={style.dish.row}>
          {heading}
          <Box sx={style.dish.dots} />
          {price}
        </Flex>
        {description}
        {unavailable}
      </Box>
    );
  }

  return (
    <Grid
      as="article"
      sx={compact ? style.shared.root : style.feature.row}
      data-component="menu-product-card"
      data-image-first={imageFirst}
      data-has-image={Boolean(item.image)}
      data-compact={compactLayout}
    >
      {!compact && item.image ? (
        <MenuProductImage image={item.image} title={title || ''} priority={priority} />
      ) : compactLayout ? null : (
        <Box
          sx={style.feature.imageSpace}
          data-slot="menu-image"
          data-placeholder="true"
          aria-hidden="true"
        />
      )}
      <Flex sx={compact ? style.shared.card : style.feature.card} data-slot="menu-card-copy">
        {heading}
        <MenuDivider compact />
        {description}
        <Box
          sx={compact ? style.shared.priceLine : style.feature.priceLine}
          data-slot="menu-price-divider"
        />
        {item.menuPresentation !== 'notice' && price}
        {unavailable}
      </Flex>
    </Grid>
  );
}

const style = {
  shared: {
    root: { display: 'flex', minWidth: '0' },
    card: {
      width: '100%',
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center',
      padding: '0 5px',
    },
    title: {
      width: '100%',
      fontFamily: 'inherit',
      fontSize: '24px',
      fontWeight: '600',
      textTransform: 'uppercase',
      lineHeight: '1.3',
      letterSpacing: '1.2px',
      marginBottom: '10px',
    },
    description: {
      width: '100%',
      fontSize: '18px',
      lineHeight: '1.5',
      whiteSpace: 'pre-line',
      marginTop: '10px',
      marginBottom: '20px',
    },
    priceLine: {
      width: '70%',
      height: '1px',
      background: 'shell.menuBorder',
      marginTop: 'auto',
      marginBottom: '10px',
    },
  },
  artisan: {
    content: {
      padding: '20px 0 20px 30px',
      '@media (max-width: 1199px)': { paddingInline: '0' },
      '@media (max-width: 640px)': { paddingInline: '0' },
    },
    title: {
      fontFamily: 'inherit',
      fontSize: '30px',
      lineHeight: '36px',
      fontWeight: '400',
      textTransform: 'uppercase',
      marginBottom: '5px',
      '@media (max-width: 640px)': { fontSize: '24px', lineHeight: '32px' },
    },
    description: {
      color: 'shell.gold',
      fontStyle: 'italic',
      fontSize: '18px',
      lineHeight: '1.5',
      whiteSpace: 'pre-line',
      '@media (max-width: 640px)': { fontSize: '16px' },
    },
    photo: {
      margin: '0 45px 20px',
      '@media (max-width: 1199px)': { marginInline: '0' },
      '@media (max-width: 640px)': { marginInline: '0' },
    },
  },
  notice: {
    content: {
      padding: '20px 0 14.4px 30px',
      '@media (max-width: 1199px)': { paddingInline: '0' },
      '@media (max-width: 640px)': { paddingInline: '0' },
    },
    title: {
      fontFamily: 'inherit',
      fontSize: '30px',
      lineHeight: '36px',
      fontWeight: '400',
      textTransform: 'uppercase',
      textAlign: 'center',
      marginBottom: '20px',
      '@media (max-width: 640px)': { fontSize: '24px', lineHeight: '32px' },
    },
    lead: {
      fontSize: '22px',
      lineHeight: '1.5',
      marginBottom: '19.4px',
      '@media (max-width: 640px)': { fontSize: '18px' },
    },
    details: {
      fontSize: '18px',
      lineHeight: '1.5',
      color: 'shell.gold',
      fontStyle: 'italic',
      whiteSpace: 'pre-line',
      '@media (max-width: 640px)': { fontSize: '16px' },
    },
  },
  feature: {
    row: {
      gridTemplateColumns: 'calc(45% - 12px) calc(55% + 12px)',
      alignItems: 'center',
      padding: '20px 0',
      minHeight: '340px',
      '&[data-image-first="false"]': {
        gridTemplateColumns: 'calc(55% + 12px) calc(45% - 12px)',
        '& > [data-slot="menu-image"]': { order: '2' },
        '& > [data-slot="menu-card-copy"]': { order: '1', marginRight: '0', marginLeft: '25px' },
      },
      '&[data-compact="true"][data-has-image="false"]': {
        display: 'block',
        minHeight: '0',
        padding: '10px 0',
        '& > [data-slot="menu-card-copy"]': { margin: '0', minHeight: '0' },
      },
      '@media (max-width: 1199px)': {
        gridTemplateColumns: 'minmax(0, 1fr)',
        minHeight: 'auto',
        padding: '20px 0',
        '&[data-image-first="false"]': {
          gridTemplateColumns: 'minmax(0, 1fr)',
          '& > [data-slot="menu-image"]': { order: '1' },
          '& > [data-slot="menu-card-copy"]': { order: '2', margin: '0' },
        },
      },
    },
    imageSpace: { height: '300px', '@media (max-width: 1199px)': { display: 'none' } },
    card: {
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: '15px',
      marginBlock: '25px',
      marginRight: '25px',
      background: 'shell.menuCard',
      border: '1px solid',
      borderColor: 'shell.menuBorder',
      minHeight: '250px',
      '@media (max-width: 1199px)': { margin: '0', minHeight: 'auto', paddingBlock: '25px' },
    },
    title: {
      width: '100%',
      fontFamily: 'inherit',
      fontSize: '20px',
      fontWeight: '600',
      textTransform: 'uppercase',
      lineHeight: '1.3',
      letterSpacing: '1.2px',
      paddingBottom: '5px',
      '@media (max-width: 1024px)': { fontSize: '18px' },
    },
    description: {
      width: '100%',
      textAlign: 'center',
      fontSize: '16px',
      lineHeight: '24px',
      marginTop: '5px',
      whiteSpace: 'pre-line',
    },
    priceLine: { width: '70%', height: '1px', background: 'shell.menuBorder', margin: '5px auto' },
    price: {
      fontSize: '20px',
      fontWeight: '700',
      letterSpacing: '1.3px',
      lineHeight: '30px',
    },
  },
  dish: {
    root: {
      marginBottom: '30px',
      '&[data-has-description="false"]': { paddingBottom: '10px' },
    },
    row: { alignItems: 'center', gap: '10px' },
    title: {
      fontFamily: 'inherit',
      fontSize: '22px',
      fontWeight: '600',
      lineHeight: '1',
      '@media (max-width: 640px)': { fontSize: '18px' },
    },
    dots: { flex: '1', minWidth: '12px', borderBottom: '2px dotted', borderColor: 'shell.gold' },
    price: { fontSize: '24px', whiteSpace: 'nowrap', lineHeight: '24px' },
    amount: { fontWeight: '700' },
    currency: { fontSize: '0.9em', fontWeight: '400' },
    listAmount: { fontSize: '18px', fontWeight: '600', lineHeight: '24px' },
    listSpacing: { fontSize: '24px', fontWeight: '600', lineHeight: '24px' },
    listCurrency: { fontSize: '16px', fontWeight: '400', lineHeight: '24px' },
    description: {
      fontSize: '18px',
      lineHeight: '1',
      marginTop: '10px',
      whiteSpace: 'pre-line',
      '@media (max-width: 640px)': { fontSize: '16px' },
    },
    link: { _hover: { color: 'shell.gold' } },
    unavailable: { fontSize: '14px', color: 'fg.muted', marginTop: '8px' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
