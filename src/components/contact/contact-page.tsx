import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { LuChevronDown } from 'react-icons/lu';

import { ReservationBanner } from '@/components/sections/reservation-banner';
import { SocialLinks } from '@/components/shared/social-links';
import {
  Box,
  Flex,
  Frame,
  Grid,
  Heading,
  Icon,
  Link,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import { restaurant } from '@/config/site';
import content from '@/content/contact.json';
import type { Locale } from '@/i18n/routing';

export async function ContactPage({ locale }: { locale: Locale }) {
  const copy = content[locale];
  const t = await getTranslations('Contact');
  const shell = await getTranslations('Shell');

  return (
    <Box sx={style.page.root} data-component="contact-page">
      <Box as="section" sx={style.hero.root} aria-label={t('heroAlt')}>
        <Box asChild sx={style.hero.image}>
          <Image
            src="/images/contact/BAR-HP-1.webp"
            alt={t('heroAlt')}
            fill
            sizes="100vw"
            preload
            fetchPriority="high"
          />
        </Box>
        <Link href="#contact-details" sx={style.hero.scroll} aria-label={t('scrollToContact')}>
          <Icon asChild sx={style.hero.arrow}>
            <LuChevronDown />
          </Icon>
        </Link>
      </Box>
      <Box
        as="section"
        id="contact-details"
        sx={style.contact.root}
        aria-labelledby="contact-title"
      >
        <Grid sx={style.contact.grid}>
          <Flex sx={style.contact.details}>
            <Heading as="h1" id="contact-title" sx={style.contact.title}>
              {copy.headings[0]}
            </Heading>
            <SocialLinks variant="contact" />
            <Flex as="address" sx={style.contact.address}>
              <Link href={restaurant.phoneHref} sx={style.contact.link}>
                +381 66 323424
              </Link>
              <Link href={`mailto:${restaurant.email}`} sx={style.contact.link}>
                {restaurant.email}
              </Link>
              <Link
                href={restaurant.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                sx={style.contact.location}
              >
                <Text sx={style.contact.line}>Trg Slobode 4,</Text>
                <Text sx={style.contact.line}>21000 Novi Sad,</Text>
                <Text sx={style.contact.line}>{shell('country')}</Text>
              </Link>
            </Flex>
          </Flex>
          <Frame
            sx={style.contact.map}
            src={copy.map}
            title={t('mapTitle')}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </Grid>
      </Box>
      <Box as="section" sx={style.intro.root} aria-label={t('about')}>
        <Box sx={style.intro.content}>
          {copy.paragraphs.slice(0, 2).map((paragraph) => (
            <Text key={paragraph} sx={style.intro.paragraph}>
              {paragraph}
            </Text>
          ))}
        </Box>
      </Box>
      <Box as="section" sx={style.history.root} aria-labelledby="contact-history">
        <Box sx={style.history.content}>
          <Heading as="h2" id="contact-history" sx={style.history.title}>
            {copy.headings[1]}
          </Heading>
          {copy.paragraphs.slice(2, 5).map((paragraph) => (
            <Text key={paragraph} sx={style.history.paragraph}>
              {paragraph}
            </Text>
          ))}
        </Box>
      </Box>
      <Box as="section" sx={style.legend.root} aria-labelledby="contact-legend">
        <Box sx={style.legend.content}>
          <Heading as="h2" id="contact-legend" sx={style.legend.title}>
            {copy.headings[2]}
          </Heading>
          <Text sx={style.legend.paragraph}>{copy.paragraphs[5]}</Text>
        </Box>
      </Box>
      <ReservationBanner />
    </Box>
  );
}

const style = {
  page: { root: { fontFamily: 'heading', color: 'shell.text', bg: 'shell.contact' } },
  hero: {
    root: { position: 'relative', height: '90svh', overflow: 'hidden' },
    image: {
      objectFit: 'cover',
      objectPosition: 'center',
      animation: 'petrusHeroZoom 12s linear both',
      '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
    },
    scroll: {
      position: 'absolute',
      bottom: '7%',
      left: '50%',
      transform: 'translateX(-50%)',
      color: 'shell.text',
      opacity: 0.8,
      _hover: { opacity: 1 },
    },
    arrow: { width: '64px', height: '64px', strokeWidth: '1px' },
  },
  contact: {
    root: {
      position: 'relative',
      padding: '5%',
      bg: 'shell.contact',
      boxShadow: '0 0 10px 5px {colors.shell.shadow}',
      '@media (max-width: 640px)': { padding: '0' },
    },
    grid: {
      gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
      alignItems: 'center',
      padding: '20px 20px 27px',
      gap: '20px',
      '@media (max-width: 640px)': {
        gridTemplateColumns: '1fr',
        padding: '20px 10px',
        gap: '20px',
      },
    },
    details: {
      minWidth: '0',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: '10px',
    },
    title: {
      maxWidth: '100%',
      overflowWrap: 'anywhere',
      fontSize: '40px',
      fontWeight: '400',
      lineHeight: '1.2',
      letterSpacing: '5px',
      paddingBottom: '1%',
      '@media (max-width: 640px)': { fontSize: '30px', padding: '5%' },
    },
    address: {
      fontStyle: 'normal',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '24px',
      fontSize: '16px',
      lineHeight: '1.5',
      '@media (max-width: 1024px)': { fontSize: '14px' },
      '@media (max-width: 640px)': { fontSize: '13px' },
    },
    link: { _hover: { color: 'shell.gold' } },
    location: { textAlign: 'center', _hover: { color: 'shell.gold' } },
    line: { lineHeight: '1.5', margin: '0' },
    map: { width: '100%', height: '500px', border: '0', filter: 'grayscale(1)', display: 'block' },
  },
  intro: {
    root: { padding: '5%', background: "url('/images/contact/Petrus-pozadina.jpg') repeat" },
    content: {
      maxWidth: '1140px',
      mx: 'auto',
      padding: '20px 30px',
      textAlign: 'center',
      '@media (max-width: 640px)': { padding: '20px 10px' },
    },
    paragraph: {
      fontSize: '17px',
      fontWeight: '400',
      lineHeight: '1.5',
      marginBottom: '14.4px',
      '@media (max-width: 1024px)': { fontSize: '15px' },
      '@media (max-width: 640px)': { fontSize: '14px' },
    },
  },
  history: {
    root: {
      position: 'relative',
      padding: '5%',
      bg: 'shell.contact',
      boxShadow: '0 0 10px 5px {colors.shell.shadow}',
      '@media (max-width: 640px)': { padding: '0' },
    },
    content: {
      maxWidth: '1140px',
      mx: 'auto',
      padding: '10px',
      textAlign: 'center',
      '@media (max-width: 640px)': { padding: '5%' },
    },
    title: {
      textStyle: 'contactSectionTitle',
      paddingBottom: '3%',
      marginBottom: '20px',
      '@media (max-width: 1024px)': { padding: '3%' },
      '@media (max-width: 640px)': { padding: '5%' },
    },
    paragraph: { textStyle: 'contactParagraph' },
  },
  legend: {
    root: {
      padding: '5% 0',
      background: "url('/images/contact/Petrus-pozadina-2.jpg') repeat",
      '@media (max-width: 1024px)': { padding: '5%' },
    },
    content: { maxWidth: '1140px', mx: 'auto', padding: '10px', textAlign: 'center' },
    title: {
      textStyle: 'contactSectionTitle',
      paddingBottom: '3%',
      marginBottom: '20px',
      '@media (max-width: 1024px)': { padding: '3%' },
      '@media (max-width: 640px)': { padding: '5%' },
    },
    paragraph: { textStyle: 'contactParagraph' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
