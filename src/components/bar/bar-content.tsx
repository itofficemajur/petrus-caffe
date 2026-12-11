import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { LuChevronDown } from 'react-icons/lu';

import { MarbleFeature } from '@/components/sections/marble-feature';
import { ReservationBanner } from '@/components/sections/reservation-banner';
import {
  Box,
  Flex,
  Grid,
  Heading,
  Link,
  type SystemStyleObject,
  Text,
  VisuallyHidden,
} from '@/components/ui/chakra';
import copy from '@/content/bar.json';
import { barLayout } from '@/content/bar-layout';
import { barFeatureMedia } from '@/content/bar-media';
import type { Locale } from '@/i18n/routing';
import type { BarNode, BarResult } from '@/lib/bar/types';
import { barSerif } from '@/theme/bar-font';

export async function BarContent({ locale, bar }: { locale: Locale; bar: BarResult }) {
  const t = await getTranslations({ locale, namespace: 'Bar' });
  const shell = await getTranslations({ locale, namespace: 'Shell' });
  const data = bar.status === 'ready' ? bar.data : null;

  return (
    <Box data-component="bar-page" className={barSerif.variable} sx={style.page.root}>
      {data?.heroImage && (
        <Box as="section" sx={style.hero.root} aria-label={t('heroAlt')}>
          <Box asChild sx={style.hero.image}>
            <Image
              src={data.heroImage.url}
              alt={t('heroAlt')}
              fill
              sizes="100vw"
              preload
              fetchPriority="high"
            />
          </Box>
          <Link href="#bar-introduction" aria-label={shell('bar')} sx={style.hero.cue}>
            <LuChevronDown aria-hidden="true" />
          </Link>
        </Box>
      )}
      <Box as="section" id="bar-introduction" sx={style.intro.root} aria-labelledby="bar-title">
        <VisuallyHidden>
          <Heading as="h1" id="bar-title">
            {shell('bar')}
          </Heading>
        </VisuallyHidden>
        <Box sx={style.intro.copy}>
          {copy[locale].intro.map((paragraph) => (
            <Text key={paragraph} sx={style.intro.paragraph}>
              {paragraph}
            </Text>
          ))}
        </Box>
      </Box>
      {bar.status !== 'ready' ? (
        <Box sx={style.page.status}>
          <Text role="status">{t(bar.status)}</Text>
        </Box>
      ) : (
        <>
          {data?.groups.length === 0 && (
            <Box sx={style.page.status}>
              <Text>{t('empty')}</Text>
            </Box>
          )}
          {data?.groups.map((group, index) => {
            const images =
              barFeatureMedia[group.id] ?? (group.image ? ([group.image.url] as const) : undefined);
            if (!images) {
              return null;
            }

            return (
              <MarbleFeature
                key={group.id}
                id={`bar-feature-${group.id}`}
                title={group.titles[locale] || ''}
                text={group.descriptions[locale] || copy[locale].features[index]?.description || ''}
                images={images}
                imageAlt={group.titles[locale] || ''}
                action={{
                  kind: 'anchor',
                  href: `#bar-group-${group.id}`,
                  text: copy[locale].features[index]?.action || group.titles[locale] || '',
                }}
                imagePosition={index % 2 ? 'right' : 'left'}
                paragraphAlign={index % 2 ? 'right' : 'justify'}
                componentName="bar-feature"
              />
            );
          })}
          {data?.groups.map((group, index) => (
            <BarSection
              key={group.id}
              node={group}
              locale={locale}
              depth={0}
              displayTitle={copy[locale].features[index]?.action}
              unavailable={t('unavailable')}
            />
          ))}
        </>
      )}
      {data?.heroImage && <ReservationBanner />}
    </Box>
  );
}

function BarSection({
  node,
  locale,
  depth,
  unavailable,
  displayTitle,
  inlineQuantity = false,
}: {
  node: BarNode;
  locale: Locale;
  depth: number;
  unavailable: string;
  displayTitle?: string;
  inlineQuantity?: boolean;
}) {
  const title = node.titles[locale];
  if (!title) {
    return null;
  }
  const presentation = barLayout[node.id];
  const headingStyle =
    presentation?.heading ??
    (depth >= 3 && node.items.every((item) => item.kind === 'drink') ? 'plain' : 'category');
  const heading = `h${Math.min(depth + 2, 6)}` as 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  if (node.kind === 'drink') {
    // Imported entries can repeat serving/price metadata in the description.
    const servingPattern =
      /(?:Serving|Adag|Portion|Menge|Количество|Объем|Объём):\s*(\d+(?:[.,]\d+)?\s*l)\s*$/i;
    const serving = title.match(/\s*\(?(\d+(?:[.,]\d+)?\s*l)\)?$/i);
    const drinkTitle = serving ? title.slice(0, serving.index).trim() : title;
    const rawDescription = node.descriptions[locale];
    const servingDescription = rawDescription?.match(servingPattern);
    const quantity =
      node.quantity !== undefined || node.unit
        ? [node.quantity, node.unit].filter((value) => value !== undefined).join(' ')
        : (serving?.[1] ?? servingDescription?.[1]);
    let description = rawDescription?.replace(servingPattern, '').replace(/;\s*$/, '').trim();
    const repeatedPrice = description?.match(/^(\d+(?:[.,]\d+)?)\s*RSD$/i);
    if (repeatedPrice && Number(repeatedPrice[1].replace(',', '.')) === node.price) {
      description = '';
    }
    if (description === quantity) {
      description = '';
    }

    return (
      <Box as="article" sx={style.drink.root} data-drink-id={node.id}>
        <Flex sx={style.drink.line}>
          <Heading as={heading} sx={style.drink.title}>
            {drinkTitle}
            {inlineQuantity && quantity && (
              <Text as="span" sx={style.drink.inlineQuantity}>
                {' '}
                {quantity}
              </Text>
            )}
          </Heading>
          {node.price !== undefined && (
            <Text sx={style.drink.price} data-slot="price">
              {[node.price, node.priceAlternative]
                .filter((price): price is number => price !== undefined)
                .map((price) =>
                  new Intl.NumberFormat(locale, {
                    useGrouping: false,
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                  }).format(price),
                )
                .join('/')}{' '}
              RSD
            </Text>
          )}
        </Flex>
        {description && <Text sx={style.drink.description}>{description}</Text>}
        {!inlineQuantity && quantity && <Text sx={style.drink.description}>{quantity}</Text>}
        {node.available === false && <Text sx={style.drink.description}>{unavailable}</Text>}
        {node.image && (
          <Box asChild sx={style.drink.image}>
            <Image
              src={node.image.url}
              alt={title}
              width={node.image.width}
              height={node.image.height}
              loading="eager"
              sizes="(max-width: 767px) 90vw, 500px"
            />
          </Box>
        )}
      </Box>
    );
  }

  return (
    <Box
      as="section"
      id={`bar-group-${node.id}`}
      aria-labelledby={`bar-heading-${node.id}`}
      data-bar-group={node.id}
      data-depth={depth}
      data-heading-style={headingStyle}
      data-uppercase-drinks={presentation?.uppercaseDrinks ? 'true' : undefined}
      sx={
        depth === 0
          ? style.group.major
          : headingStyle === 'plain'
            ? style.group.plain
            : headingStyle === 'wide' || headingStyle === 'hidden'
              ? style.group.band
              : style.group.nested
      }
    >
      {headingStyle === 'hidden' && (
        <VisuallyHidden>
          <Heading as={heading} id={`bar-heading-${node.id}`}>
            {title}
          </Heading>
        </VisuallyHidden>
      )}
      {headingStyle !== 'hidden' && (
        <Heading
          as={heading}
          id={`bar-heading-${node.id}`}
          sx={
            headingStyle === 'wide'
              ? depth === 0
                ? style.group.majorTitle
                : style.group.bandTitle
              : headingStyle === 'plain'
                ? style.group.subtitle
                : style.group.title
          }
        >
          {displayTitle || title}
        </Heading>
      )}
      {headingStyle !== 'plain' && headingStyle !== 'hidden' && (
        <Divider
          wide={headingStyle === 'wide'}
          variant={presentation?.divider ?? (depth > 0 ? 'band' : undefined)}
        />
      )}
      {node.descriptions[locale] && (
        <Text sx={style.group.description}>{node.descriptions[locale]}</Text>
      )}
      {node.image && (
        <Box asChild sx={style.group.image}>
          <Image
            src={node.image.url}
            alt={title}
            width={node.image.width}
            height={node.image.height}
            loading="eager"
            sizes="(max-width: 767px) 100vw, 1200px"
          />
        </Box>
      )}
      <BarItems
        node={node}
        locale={locale}
        depth={depth}
        unavailable={unavailable}
        inlineQuantity={inlineQuantity || node.id === '4RKrHZAeYhunrVIrW57iWb'}
      />
      {depth === 0 && (
        <Flex sx={style.divider.separator} aria-hidden="true">
          <Box sx={style.divider.goldLine} />
          <Image
            src="/images/home/petrus-ornament.svg"
            alt=""
            width={50}
            height={50}
            loading="eager"
          />
          <Box sx={style.divider.goldLine} />
        </Flex>
      )}
    </Box>
  );
}

function BarItems({
  node,
  locale,
  depth,
  unavailable,
  inlineQuantity,
}: {
  node: BarNode;
  locale: Locale;
  depth: number;
  unavailable: string;
  inlineQuantity: boolean;
}) {
  const presentation = barLayout[node.id];
  const render = (item: BarNode) => (
    <BarSection
      key={item.id}
      node={item}
      locale={locale}
      depth={depth + 1}
      unavailable={unavailable}
      inlineQuantity={inlineQuantity}
    />
  );
  if (!presentation?.columns) {
    return <Box sx={style.group.items}>{node.items.map(render)}</Box>;
  }
  // A wide child starts a new band below both independent columns.
  const bands: Array<BarNode[] | BarNode> = [];
  let run: BarNode[] = [];
  for (const item of node.items) {
    if (item.kind === 'group' && barLayout[item.id]?.heading === 'wide') {
      if (run.length) {
        bands.push(run);
        run = [];
      }
      bands.push(item);
    } else {
      run.push(item);
    }
  }
  if (run.length) {
    bands.push(run);
  }

  return (
    <Box sx={style.group.items}>
      {bands.map((band) => {
        if (!Array.isArray(band)) {
          return render(band);
        }
        const split = band.findIndex((item) => item.id === presentation.rightStartsAt);
        const boundary = split < 0 ? band.length : split;

        return (
          <Grid key={band[0].id} sx={style.group.columns} data-bar-columns="true">
            <Box sx={style.group.column} data-bar-column="left">
              {band.slice(0, boundary).map(render)}
            </Box>
            <Box sx={style.group.column} data-bar-column="right">
              {band.slice(boundary).map(render)}
            </Box>
          </Grid>
        );
      })}
    </Box>
  );
}

function Divider({
  wide = false,
  variant,
}: {
  wide?: boolean;
  variant?: 'offer' | 'glass' | 'band';
}) {
  const dividerStyle = wide ? style.divider[variant ?? 'wide'] : style.divider.root;

  return (
    <Flex sx={dividerStyle} aria-hidden="true">
      <Box sx={style.divider.line} />
      <Box asChild sx={wide ? style.divider.wideImage : style.divider.image}>
        <Image
          src="/images/bar/divider-ornament.svg"
          alt=""
          width={35}
          height={35}
          loading="eager"
        />
      </Box>
      <Box sx={style.divider.line} />
    </Flex>
  );
}

const style = {
  page: {
    root: { background: 'shell.gallery', color: 'fg', fontFamily: 'var(--font-petrus-bar-serif)' },
    status: { maxWidth: '1200px', margin: 'auto', padding: '40px 24px' },
  },
  hero: {
    root: { position: 'relative', width: '100%', height: '90vh', background: 'shell.header' },
    image: { width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' },
    cue: {
      position: 'absolute',
      bottom: '8%',
      left: 'calc(50% - 30px)',
      color: 'white',
      fontSize: '60px',
      _focusVisible: { outline: '2px solid', outlineColor: 'shell.gold' },
    },
  },
  intro: {
    root: {
      padding: '5%',
      textAlign: 'center',
      '@media (max-width: 640px)': { padding: '10% 5%' },
    },
    copy: {
      minHeight: '30vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      paddingBottom: '3%',
    },
    paragraph: {
      fontSize: '16px',
      lineHeight: '1.5',
      marginBottom: '14.4px',
      '@media (max-width: 1024px)': { fontSize: '15px' },
      '@media (max-width: 640px)': { fontSize: '14px' },
    },
  },
  divider: {
    wide: {
      alignItems: 'center',
      gap: '12px',
      width: '100%',
      margin: '10px auto 30px',
      '@media (max-width: 640px)': { width: '80%' },
    },
    offer: { alignItems: 'center', gap: '12px', width: '80%', margin: '10px auto 30px' },
    glass: {
      alignItems: 'center',
      gap: '12px',
      width: '33%',
      margin: '10px auto 30px',
      '@media (max-width: 640px)': { width: '60%' },
    },
    band: { alignItems: 'center', gap: '12px', width: '60%', margin: '10px auto 30px' },
    wideImage: { width: '35px', height: '35px', objectFit: 'contain', flexShrink: '0' },
    separator: {
      alignItems: 'center',
      gap: '16px',
      width: '75%',
      height: '100px',
      margin: '40px auto 0',
    },
    goldLine: { height: '1px', background: 'shell.gold', flex: '1' },
    root: {
      alignItems: 'center',
      gap: '12px',
      width: '100%',
      margin: '20px auto 30px',
      breakAfter: 'avoid',
    },
    line: { height: '1px', background: 'fg', flex: '1' },
    image: { width: '25px', height: '25px', objectFit: 'contain', flexShrink: '0' },
  },
  group: {
    bandTitle: {
      fontFamily: 'inherit',
      fontSize: '35px',
      fontWeight: '400',
      lineHeight: '1.2',
      textAlign: 'center',
      textTransform: 'uppercase',
      letterSpacing: '4px',
      color: 'shell.footer',
      '@media (max-width: 640px)': { fontSize: '28px' },
    },
    major: {
      padding: '5%',
      scrollMarginTop: '100px',
      '@media (max-width: 640px)': { padding: '24px 3px' },
    },
    band: { minWidth: '0', paddingBlock: '20px', scrollMarginTop: '100px' },
    nested: {
      '&[data-uppercase-drinks="true"] article :is(h3,h4,h5,h6)': { textTransform: 'uppercase' },
      minWidth: '0',
      scrollMarginTop: '100px',
      padding: '20px 10px',
    },
    majorTitle: {
      fontFamily: 'inherit',
      fontSize: '40px',
      lineHeight: '1.2',
      fontWeight: '400',
      textAlign: 'center',
      textTransform: 'uppercase',
      letterSpacing: '5px',
      color: 'shell.footer',
      '@media (max-width: 640px)': { fontSize: '30px' },
    },
    title: {
      fontFamily: 'inherit',
      fontSize: '25px',
      lineHeight: '1.2',
      fontWeight: '700',
      textAlign: 'center',
      textTransform: 'uppercase',
      letterSpacing: '2px',
      color: 'shell.footer',
      breakAfter: 'avoid',
      overflowWrap: 'anywhere',
      '@media (max-width: 640px)': { fontSize: '18px' },
    },
    description: { marginBottom: '24px', whiteSpace: 'pre-line', lineHeight: '1.5' },
    columns: {
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: '6%',
      paddingInline: '5%',
      alignItems: 'start',
      '@media (max-width: 640px)': {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: '0',
        paddingInline: '0',
      },
    },
    column: { minWidth: '0' },
    plain: { minWidth: '0', paddingBlock: '12px', scrollMarginTop: '100px' },
    subtitle: {
      fontFamily: 'inherit',
      fontSize: '25px',
      lineHeight: '1.2',
      fontWeight: '700',
      color: 'shell.footer',
      letterSpacing: '2px',
      marginBottom: '24px',
      overflowWrap: 'anywhere',
      '@media (max-width: 640px)': { fontSize: '18px' },
    },
    items: { minWidth: '0' },
    image: {
      width: '100%',
      height: 'auto',
      maxHeight: '420px',
      objectFit: 'cover',
      marginBottom: '32px',
    },
  },
  drink: {
    inlineQuantity: { fontSize: '0.85em', fontWeight: '400', whiteSpace: 'nowrap' },
    root: { minWidth: '0', breakInside: 'avoid', marginBottom: '30px' },
    line: {
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: '16px',
      marginBottom: '10px',
    },
    title: {
      fontFamily: 'inherit',
      fontSize: '18px',
      lineHeight: '1.5',
      fontWeight: '600',
      minWidth: '0',
      overflowWrap: 'anywhere',
      '@media (max-width: 640px)': { fontSize: '14px' },
    },
    price: {
      fontSize: '18px',
      lineHeight: '1.5',
      fontWeight: '600',
      whiteSpace: 'nowrap',
      flexShrink: '0',
      '@media (max-width: 640px)': { fontSize: '14px' },
    },
    description: {
      fontSize: '14px',
      lineHeight: '1.5',
      whiteSpace: 'pre-line',
      '@media (max-width: 640px)': { fontSize: '12px' },
    },
    image: {
      width: '100%',
      height: 'auto',
      maxHeight: '300px',
      objectFit: 'contain',
      marginTop: '16px',
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
