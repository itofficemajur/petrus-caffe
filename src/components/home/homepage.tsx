import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

import { ReservationBanner } from '@/components/sections/reservation-banner';
import {
  Box,
  Grid,
  Heading,
  Link,
  type SystemStyleObject,
  Text,
  VisuallyHidden,
} from '@/components/ui/chakra';
import content from '@/content/home.json';
import { homeMedia } from '@/content/home-media';
import { Link as LocaleLink } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

import { HomeMotion } from './home-motion';
import { PhotoSlideshow } from './photo-slideshow';

// Explicit migration snapshot; replace with validated Contentful entries after import.
export async function Homepage({ locale }: { locale: Locale }) {
  const copy = content[locale];
  const t = await getTranslations('Home');
  const shell = await getTranslations('Shell');
  const features = [
    {
      key: 'food',
      copy: copy.food,
      images: homeMedia.food,
      href: '/menu' as const,
      cta: shell('food'),
      label: t('foodPhotos'),
    },
    {
      key: 'bar',
      copy: copy.bar,
      images: homeMedia.bar,
      href: '/bar' as const,
      cta: shell('bar'),
      label: t('barPhotos'),
    },
    {
      key: 'ambience',
      copy: copy.ambience,
      images: homeMedia.ambience,
      href: '/gallery' as const,
      cta: shell('gallery'),
      label: t('ambiencePhotos'),
    },
  ];

  return (
    <HomeMotion>
      <Box
        as="section"
        sx={style.hero.root}
        aria-labelledby="home-title"
        data-component="home-hero"
      >
        <VisuallyHidden asChild>
          <Heading as="h1" id="home-title">
            {t('seoTitle')}
          </Heading>
        </VisuallyHidden>
        <Box asChild sx={style.hero.image}>
          <Image src={homeMedia.hero} alt={t('heroAlt')} fill sizes="100vw" preload />
        </Box>
        <Box asChild sx={style.hero.emblem}>
          <Image
            src={homeMedia.emblem}
            alt=""
            width={400}
            height={400}
            unoptimized
            aria-hidden="true"
          />
        </Box>
      </Box>
      <Box as="section" sx={style.intro.root} aria-label={t('about')} data-component="home-intro">
        <Box sx={style.intro.content} data-reveal="up">
          {copy.intro.map((paragraph) => (
            <Text key={paragraph} sx={style.intro.paragraph}>
              {paragraph}
            </Text>
          ))}
        </Box>
      </Box>
      {features.map(({ key, copy: section, images, href, cta, label }, index) => (
        <Grid
          as="section"
          key={key}
          sx={index === 1 ? style.feature.reverse : style.feature.root}
          aria-labelledby={`home-${key}`}
          data-component="home-feature"
        >
          <PhotoSlideshow images={images} label={label} />
          <Box sx={style.feature.panel} data-slot="panel">
            <Box sx={style.feature.content} data-reveal={index === 1 ? 'left' : 'right'}>
              <Heading
                as="h2"
                id={`home-${key}`}
                sx={index === 1 ? style.feature.reverseTitle : style.feature.title}
              >
                {section.title}
              </Heading>
              {section.paragraphs.map((paragraph) => (
                <Text key={paragraph} sx={style.feature.paragraph}>
                  {paragraph}
                </Text>
              ))}
              <Link
                unstyled={false}
                variant="feature"
                asChild
                sx={index === 1 ? style.feature.reverseAction : style.feature.action}
              >
                <LocaleLink href={href}>{cta}</LocaleLink>
              </Link>
            </Box>
          </Box>
        </Grid>
      ))}
      <ReservationBanner />
    </HomeMotion>
  );
}

const style = {
  hero: {
    root: {
      position: 'relative',
      height: '90svh',
      overflow: 'hidden',
      background: 'var(--petrus-colors-shell-header)',
    },
    image: {
      objectFit: 'cover',
      objectPosition: 'center',
      animation: 'petrusHeroZoom 12s linear both',
      '@media (prefers-reduced-motion: reduce)': {
        animation: 'none !important',
      },
    },
    emblem: {
      position: 'absolute',
      left: '50%',
      // Match the source's width-relative offset while keeping the ornament inside short viewports.
      top: 'clamp(0px, calc(100% - 35vw), calc(100% - 400px))',
      transform: 'translateX(-50%)',
      width: '400px',
      height: '400px',
      objectFit: 'contain',
      animation: 'petrusEmblemAppear 1.2s ease both',
      '@media (max-width: 1024px)': {
        width: '300px',
        height: '300px',
        top: 'clamp(0px, calc(100% - 80vw), calc(100% - 300px))',
      },
      '@media (max-width: 640px)': {
        width: '200px',
        height: '200px',
        top: 'clamp(0px, calc(100% - 130vw), calc(100% - 200px))',
      },
      '@media (prefers-reduced-motion: reduce)': {
        animation: 'none !important',
      },
    },
  },
  intro: {
    root: {
      position: 'relative',
      zIndex: '1',
      marginTop: '-20px',
      padding: '6% 5% 5%',
      textAlign: 'center',
      color: 'var(--petrus-colors-shell-text)',
      background:
        "var(--petrus-colors-shell-footer) url('/images/home/Petrus-pozadina.jpg') repeat",
      '@media (max-width: 640px)': {
        padding: '6% 6% 4%',
      },
    },
    content: {
      padding: '10px',
      maxWidth: '1600px',
      marginInline: 'auto',
      fontSize: '17px',
      '@media (max-width: 640px)': {
        fontSize: '16px',
      },
    },
    paragraph: {
      lineHeight: '1.5',
      marginBottom: '16px',
    },
  },
  feature: {
    root: {
      position: 'relative',
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
      background: 'var(--petrus-colors-shell-header)',
      boxShadow: '0 0 10px 3px var(--petrus-colors-shell-shadow)',
    },
    reverse: {
      position: 'relative',
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
      background: 'var(--petrus-colors-shell-header)',
      boxShadow: '0 0 10px 3px var(--petrus-colors-shell-shadow)',
      '& [data-component="photo-slideshow"]': {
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
