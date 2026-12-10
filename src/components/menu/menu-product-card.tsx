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
}: {
  item: MenuNode;
  locale: Locale;
  segments: string[];
  variant?: 'feature' | 'list';
  imageFirst?: boolean;
  headingLevel?: 'h2' | 'h3';
  compact?: boolean;
}) {
  const t = useTranslations('Menu');
  const featured = (item.menuPresentation || variant) !== 'list';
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
        <Text as="span" sx={style.dish.amount}>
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
          sx={part.type === 'currency' ? style.dish.currency : style.dish.amount}
        >
          {part.value}
        </Text>
      ))}
    </Text>
  );
  const heading = (
    <Heading as={headingLevel} sx={featured ? style.feature.title : style.dish.title}>
      <Link asChild sx={style.dish.link}>
        <LocaleLink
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
    <Text sx={featured ? style.feature.description : style.dish.description}>
      {item.descriptions[locale]}
    </Text>
  );
  const unavailable = item.available === false && (
    <Text sx={style.dish.unavailable}>{t('unavailable')}</Text>
  );

  if (item.menuPresentation === 'notice' && !item.image) {
    return (
      <Box as="article" sx={style.feature.notice} data-component="menu-notice">
        {heading}
        {description}
      </Box>
    );
  }

  if (!featured) {
    return (
      <Box as="article" sx={style.dish.root} data-component="menu-price-item">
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
      sx={style.feature.row}
      data-component="menu-product-card"
      data-image-first={imageFirst}
      data-has-image={Boolean(item.image)}
      data-compact={compactLayout}
    >
      {item.image ? (
        <MenuProductImage image={item.image} title={title || ''} />
      ) : compactLayout ? null : (
        <Box
          sx={style.feature.imageSpace}
          data-slot="menu-image"
          data-placeholder="true"
          aria-hidden="true"
        />
      )}
      <Flex sx={style.feature.card} data-slot="menu-card-copy">
        {heading}
        <MenuDivider compact />
        {description}
        <Box sx={style.feature.priceLine} />
        {item.menuPresentation !== 'notice' && price}
        {unavailable}
      </Flex>
    </Grid>
  );
}

const style = {
  feature: {
    notice: { padding: '20px 50px', '@media (max-width: 640px)': { paddingInline: '10px' } },
    row: {
      gridTemplateColumns: 'calc(45% - 12px) calc(55% + 12px)',
      alignItems: 'center',
      padding: '20px',
      minHeight: '340px',
      '&[data-image-first="false"]': {
        gridTemplateColumns: 'calc(55% + 12px) calc(45% - 12px)',
        '& > [data-slot="menu-image"]': { order: '2' },
        '& > [data-slot="menu-card-copy"]': { order: '1', marginRight: '0', marginLeft: '25px' },
      },
      '&[data-compact="true"][data-has-image="false"]': {
        display: 'block',
        minHeight: '0',
        padding: '10px 20px',
        '& > [data-slot="menu-card-copy"]': { margin: '0', minHeight: '0' },
      },
      '@media (max-width: 640px)': {
        gridTemplateColumns: 'minmax(0, 1fr)',
        minHeight: 'auto',
        padding: '20px 10px',
        '&[data-image-first="false"]': {
          gridTemplateColumns: 'minmax(0, 1fr)',
          '& > [data-slot="menu-image"]': { order: '1' },
          '& > [data-slot="menu-card-copy"]': { order: '2', margin: '0' },
        },
      },
    },
    imageSpace: { height: '300px', '@media (max-width: 640px)': { display: 'none' } },
    card: {
      flexDirection: 'column',
      justifyContent: 'center',
      textAlign: 'center',
      padding: '15px',
      marginBlock: '25px',
      marginRight: '25px',
      background: 'shell.menuCard',
      border: '1px solid',
      borderColor: 'shell.menuBorder',
      minHeight: '250px',
      '@media (max-width: 640px)': { margin: '0', minHeight: 'auto', paddingBlock: '25px' },
    },
    title: {
      fontFamily: 'inherit',
      fontSize: '20px',
      fontWeight: '600',
      textTransform: 'uppercase',
      lineHeight: '1.3',
      letterSpacing: '1.2px',
      paddingBottom: '5px',
      '@media (max-width: 1024px)': { fontSize: '18px' },
    },
    description: { fontSize: '16px', lineHeight: '24px', marginTop: '3px', whiteSpace: 'pre-line' },
    priceLine: { width: '70%', height: '1px', background: 'shell.menuBorder', margin: '5px auto' },
    price: {
      fontSize: '20px',
      fontWeight: '700',
      letterSpacing: '1.3px',
      paddingTop: '5px',
      lineHeight: '30px',
    },
  },
  dish: {
    root: { marginBottom: '30px' },
    row: { alignItems: 'baseline', gap: '10px' },
    title: {
      fontFamily: 'inherit',
      fontSize: '22px',
      fontWeight: '600',
      lineHeight: '1.2',
      '@media (max-width: 640px)': { fontSize: '18px' },
    },
    dots: { flex: '1', minWidth: '12px', borderBottom: '2px dotted', borderColor: 'shell.gold' },
    price: { fontSize: '18px', whiteSpace: 'nowrap', lineHeight: '1.2' },
    amount: { fontWeight: '700' },
    currency: { fontSize: '0.9em', fontWeight: '400' },
    description: {
      fontSize: '18px',
      lineHeight: '1.2',
      marginTop: '8px',
      whiteSpace: 'pre-line',
      '@media (max-width: 640px)': { fontSize: '16px' },
    },
    link: { _hover: { color: 'shell.gold' } },
    unavailable: { fontSize: '14px', color: 'fg.muted', marginTop: '8px' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
