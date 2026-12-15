import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

import { MarbleFeature } from '@/components/sections/marble-feature';
import { ReservationBanner } from '@/components/sections/reservation-banner';
import { Box, Heading, type SystemStyleObject, Text, VisuallyHidden } from '@/components/ui/chakra';
import { menuEntryHref } from '@/config/site';
import content from '@/content/home.json';
import { homeMedia } from '@/content/home-media';
import { getPhotoDescription } from '@/content/photo-metadata';
import type { Locale } from '@/i18n/routing';

import { HomeMotion } from './home-motion';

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
      href: menuEntryHref,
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
          <Image
            src={homeMedia.hero}
            alt={t('heroAlt')}
            fill
            sizes="100vw"
            preload
            fetchPriority="high"
          />
        </Box>
        <Box asChild sx={style.hero.emblem}>
          <Image
            src={homeMedia.emblem}
            data-slot="hero-emblem"
            alt=""
            width={400}
            height={400}
            loading="eager"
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
        <MarbleFeature
          key={key}
          id={`home-${key}`}
          title={section.title}
          text={section.paragraphs}
          images={[images[0], ...images.slice(1)]}
          imageAlt={label}
          imageAlts={images.map((src) => getPhotoDescription(src, locale))}
          action={{ text: cta, href }}
          imagePosition={index === 1 ? 'right' : 'left'}
          reveal
          componentName="home-feature"
        />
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
      top: '50%',
      transform: 'translate(-50%, -50%)',
      width: 'min(clamp(180px, 30vw, 400px), 60svh)',
      height: 'min(clamp(180px, 30vw, 400px), 60svh)',
      objectFit: 'contain',
      animation: 'petrusEmblemAppear 1.2s ease both',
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
} satisfies Record<string, Record<string, SystemStyleObject>>;
