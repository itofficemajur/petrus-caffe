import { useTranslations } from 'next-intl';
import { LuArrowLeft, LuArrowUpRight } from 'react-icons/lu';

import { OrnamentalDivider } from '@/components/shared/ornamental-divider';
import {
  Box,
  Flex,
  Grid,
  Heading,
  Icon,
  Link,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import { Link as LocaleLink } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import type { MenuNode } from '@/lib/menu/types';

import { MenuProductImage } from './menu-product-image';

export function MenuProductDetail({
  node,
  locale,
  segments,
  trail,
}: {
  node: MenuNode;
  locale: Locale;
  segments: string[];
  trail: MenuNode[];
}) {
  const t = useTranslations('Menu');
  const parent = trail.at(-2);
  const hasImage = Boolean(node.image && node.showImage !== false);
  const formatPrice = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'RSD',
      maximumFractionDigits: 0,
    }).format(value);

  return (
    <Box as="article" sx={style.detail.root} data-component="menu-product-detail">
      {parent && (
        <Link asChild sx={style.detail.back}>
          <LocaleLink
            prefetch={false}
            href={{ pathname: '/menu/[...segments]', params: { segments: segments.slice(0, -1) } }}
          >
            <Icon asChild>
              <LuArrowLeft />
            </Icon>
            {t('backToCategory', { title: parent.titles[locale] || '' })}
          </LocaleLink>
        </Link>
      )}
      <Box sx={style.detail.header}>
        <Text sx={style.detail.eyebrow}>{parent?.titles[locale]}</Text>
        <Heading as="h1" sx={style.detail.title}>
          {node.titles[locale]}
        </Heading>
        <Box sx={style.detail.titleDivider}>
          <OrnamentalDivider tone="gold" />
        </Box>
      </Box>
      {hasImage && node.image && (
        <Box sx={style.detail.photo}>
          <MenuProductImage
            image={node.image}
            title={node.titles[locale] || ''}
            priority
            fullWidth
          />
        </Box>
      )}
      <Grid sx={style.detail.body}>
        <Box sx={style.detail.descriptionPanel}>
          <Heading as="h2" sx={style.detail.sectionTitle}>
            {t('dishDetails')}
          </Heading>
          {node.descriptions[locale] && (
            <Text sx={style.detail.description}>{node.descriptions[locale]}</Text>
          )}
          {node.price !== undefined && (
            <Flex sx={style.detail.priceRow}>
              <Text sx={style.detail.priceLabel}>{t('price')}</Text>
              <Text sx={style.detail.price}>
                {node.priceAlternative !== undefined &&
                  `${new Intl.NumberFormat(locale).format(node.price)} / `}
                {formatPrice(node.priceAlternative ?? node.price)}
              </Text>
            </Flex>
          )}
          {node.available === false && (
            <Text sx={style.detail.unavailable}>{t('unavailable')}</Text>
          )}
        </Box>
        <Box as="section" sx={style.reservation.panel} aria-labelledby="product-reservation-title">
          <Text sx={style.reservation.eyebrow}>Petrus Caffe · Gallery · Bar</Text>
          <Heading as="h2" id="product-reservation-title" sx={style.reservation.title}>
            {t('reservationTitle')}
          </Heading>
          <Text sx={style.reservation.copy}>{t('reservationDescription')}</Text>
          <Link asChild unstyled={false} variant="primaryAction" sx={style.reservation.action}>
            <LocaleLink href="/reservations">
              {t('reserveTable')}
              <Icon asChild>
                <LuArrowUpRight />
              </Icon>
            </LocaleLink>
          </Link>
        </Box>
      </Grid>
      <Box sx={style.detail.bottomDivider}>
        <OrnamentalDivider tone="gold" />
      </Box>
    </Box>
  );
}

const style = {
  detail: {
    root: {
      minWidth: '0',
      padding: '30px 28px 20px',
      '@media (max-width: 640px)': { padding: '24px 8px 10px' },
    },
    back: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '10px',
      fontSize: '14px',
      color: 'fg.muted',
      transition: 'color 0.3s ease',
      _hover: { color: 'shell.footer' },
    },
    header: { paddingBlock: '32px 28px', textAlign: 'center' },
    eyebrow: {
      color: 'shell.footer',
      textTransform: 'uppercase',
      letterSpacing: '0.18em',
      fontSize: '13px',
      marginBottom: '12px',
    },
    title: {
      fontFamily: 'inherit',
      fontWeight: '400',
      fontSize: 'clamp(30px, 3.5vw, 48px)',
      lineHeight: '1.2',
      overflowWrap: 'anywhere',
    },
    titleDivider: { width: '80%', maxWidth: '640px', margin: '20px auto 0' },
    photo: {
      '& [data-component="menu-product-image"]': { boxShadow: 'none' },
      '& img': { maxHeight: '540px' },
    },
    body: {
      gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 1fr)',
      gap: '32px',
      marginTop: '32px',
      alignItems: 'start',
      '@media (max-width: 760px)': { gridTemplateColumns: 'minmax(0, 1fr)', gap: '24px' },
    },
    descriptionPanel: { paddingBlock: '8px' },
    sectionTitle: {
      fontFamily: 'inherit',
      fontWeight: '400',
      fontSize: '24px',
      marginBottom: '16px',
    },
    description: { fontSize: '18px', lineHeight: '1.8', whiteSpace: 'pre-line' },
    priceRow: {
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      gap: '12px',
      marginTop: '28px',
      paddingTop: '20px',
      borderTop: '1px solid {colors.shell.menuBorder}',
    },
    priceLabel: { fontSize: '15px', color: 'fg.muted' },
    price: { color: 'shell.footer', fontSize: '28px', fontWeight: '600' },
    unavailable: { marginTop: '12px', color: 'feedback.error' },
    bottomDivider: { marginTop: '36px' },
  },
  reservation: {
    panel: {
      padding: '28px',
      backgroundColor: 'shell.footer',
      backgroundImage: 'url("/images/home/Petrus-pozadina.jpg")',
      fontFamily: 'var(--font-petrus-menu-serif), var(--font-petrus-serif), Georgia, serif',
      boxShadow: '0 4px 18px {colors.shell.shadow}',
      color: 'shell.text',
      border: '1px solid {colors.shell.gold}',
      '@media (max-width: 640px)': { padding: '24px 20px' },
    },
    eyebrow: {
      color: 'shell.hover',
      fontSize: '11px',
      letterSpacing: '0.13em',
      textTransform: 'uppercase',
      marginBottom: '14px',
    },
    title: {
      fontFamily: 'inherit',
      fontWeight: '400',
      fontSize: '26px',
      lineHeight: '1.3',
      marginBottom: '12px',
    },
    copy: { fontSize: '16px', lineHeight: '1.7', marginBottom: '22px' },
    action: { width: '100%', gap: '12px', fontFamily: 'inherit', fontSize: '14px' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
