import Image from 'next/image';
import type { ComponentProps } from 'react';

import { PhotoSlideshow } from '@/components/shared/photo-slideshow';
import { Box, Grid, Heading, Link, type SystemStyleObject, Text } from '@/components/ui/chakra';
import { Link as LocaleLink } from '@/i18n/navigation';

type FeatureAction = {
  text: string;
} & (
  | { kind?: 'page'; href: ComponentProps<typeof LocaleLink>['href'] }
  | { kind: 'anchor'; href: `#${string}` }
  | { kind: 'external'; href: string; newTab?: boolean }
);

type MarbleFeatureProps = {
  id: string;
  title: string;
  text: string | readonly string[];
  images: readonly [string, ...string[]];
  imageAlt: string;
  imageAlts: readonly string[];
  action?: FeatureAction;
  imagePosition?: 'left' | 'right';
  paragraphAlign?: 'justify' | 'right';
  headingAs?: 'h2' | 'h3';
  reveal?: boolean;
  componentName?: string;
};

export function MarbleFeature({
  id,
  title,
  text,
  images,
  imageAlt,
  imageAlts,
  action,
  imagePosition = 'left',
  paragraphAlign = 'justify',
  headingAs = 'h2',
  reveal = false,
  componentName = 'marble-feature',
}: MarbleFeatureProps) {
  const reverse = imagePosition === 'right';
  const paragraphs = typeof text === 'string' ? [text] : text;

  return (
    <Grid
      as="section"
      sx={reverse ? style.feature.reverse : style.feature.root}
      aria-labelledby={id}
      data-component={componentName}
    >
      <Box sx={style.feature.media} data-slot="feature-media">
        {images.length > 1 ? (
          <PhotoSlideshow
            key={images.join('|')}
            images={images}
            imageAlts={imageAlts}
            label={imageAlt}
          />
        ) : (
          <Box asChild sx={style.feature.image}>
            <Image
              src={images[0]}
              alt={imageAlts[0] ?? imageAlt}
              fill
              loading="lazy"
              sizes="(max-width: 640px) 100vw, 50vw"
            />
          </Box>
        )}
      </Box>
      <Box sx={style.feature.panel} data-slot="panel">
        <Box
          sx={style.feature.content}
          data-reveal={reveal ? (reverse ? 'left' : 'right') : undefined}
        >
          <Heading
            as={headingAs}
            id={id}
            sx={reverse ? style.feature.reverseTitle : style.feature.title}
          >
            {title}
          </Heading>
          {paragraphs.map((paragraph, index) => (
            <Text key={index} sx={style.feature.paragraph} data-align={paragraphAlign}>
              {paragraph}
            </Text>
          ))}
          {action && (
            <Link
              unstyled={false}
              variant="feature"
              asChild={action.kind === undefined || action.kind === 'page'}
              href={
                action.kind === 'anchor' || action.kind === 'external' ? action.href : undefined
              }
              target={action.kind === 'external' && action.newTab ? '_blank' : undefined}
              rel={action.kind === 'external' && action.newTab ? 'noopener noreferrer' : undefined}
              sx={reverse ? style.feature.reverseAction : style.feature.action}
            >
              {action.kind === undefined || action.kind === 'page' ? (
                <LocaleLink href={action.href}>{action.text}</LocaleLink>
              ) : (
                action.text
              )}
            </Link>
          )}
        </Box>
      </Box>
    </Grid>
  );
}

const style = {
  feature: {
    media: {
      position: 'relative',
      minWidth: '0',
      height: '720px',
      alignSelf: 'center',
      overflow: 'hidden',
      '@media (max-width: 1024px)': { height: '60vw' },
      '@media (max-width: 640px)': { height: '53svh' },
    },
    image: { objectFit: 'cover', objectPosition: 'center' },
    root: {
      position: 'relative',
      fontFamily: 'heading',
      color: 'fg',
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
      background: 'var(--petrus-colors-shell-header)',
      boxShadow: '0 0 10px 3px var(--petrus-colors-shell-shadow)',
    },
    reverse: {
      position: 'relative',
      fontFamily: 'heading',
      color: 'fg',
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
      background: 'var(--petrus-colors-shell-header)',
      boxShadow: '0 0 10px 3px var(--petrus-colors-shell-shadow)',
      '& [data-slot="feature-media"]': {
        gridColumn: '2',
        gridRow: '1',
      },
      '& [data-slot="panel"]': {
        gridColumn: '1',
        gridRow: '1',
      },
    },
    panel: {
      position: 'relative',
      display: 'flex',
      alignItems: 'center',
      minWidth: '0',
      padding: '5%',
      background: "url('/images/home/Marble-Seamless-Texture.webp') 0 0 repeat",
      '@media (max-width: 640px)': {
        padding: '10%',
      },
      _before: {
        content: '""',
        position: 'absolute',
        inset: '0',
        background: 'var(--petrus-colors-shell-marble-overlay)',
      },
    },
    content: {
      position: 'relative',
      width: '100%',
      padding: '0',
    },
    title: {
      textStyle: 'featureTitle',
      paddingBlock: '3%',
      marginBottom: '0',
      '@media (max-width: 640px)': {
        paddingBlock: '10%',
      },
    },
    reverseTitle: {
      textStyle: 'featureTitle',
      paddingBlock: '3%',
      marginBottom: '0',
      '@media (max-width: 640px)': {
        paddingBlock: '10%',
      },
      textAlign: 'right',
    },
    paragraph: {
      textAlign: 'justify',
      '&[data-align="right"]': { textAlign: 'right' },
      fontSize: '16px',
      lineHeight: '1.5',
      marginBottom: '16px',
      overflowWrap: 'break-word',
      '@media (max-width: 1024px)': {
        fontSize: '12px',
      },
      '@media (max-width: 640px)': {
        fontSize: '12px',
      },
    },
    action: { marginTop: '16px', '@media (max-width: 640px)': { marginTop: '0' } },
    reverseAction: {
      float: 'right',
      marginTop: '16px',
      '@media (max-width: 640px)': { marginTop: '0' },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
