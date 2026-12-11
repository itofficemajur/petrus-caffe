import Image from 'next/image';

import { ReservationBanner } from '@/components/sections/reservation-banner';
import { Box, Flex, Heading, type SystemStyleObject, Text } from '@/components/ui/chakra';
import content from '@/content/reservations.json';
import type { Locale } from '@/i18n/routing';

import { ReservationForm } from './reservation-form';

export function ReservationsPage({ locale }: { locale: Locale }) {
  const copy = content[locale];

  return (
    <>
      <Box as="section" sx={style.reservations.section} data-component="reservations-page">
        <Box sx={style.reservations.content}>
          <Heading as="h1" sx={style.reservations.heading}>
            {copy.heading}
          </Heading>
          <Box sx={style.reservations.introduction}>
            {copy.paragraphs.map((paragraph) => (
              <Text key={paragraph} sx={style.reservations.paragraph}>
                {paragraph}
              </Text>
            ))}
          </Box>
          <Flex sx={style.reservations.ornament} aria-hidden="true">
            <Box as="span" sx={style.reservations.line} />
            <Box asChild sx={style.reservations.emblem}>
              <Image
                src="/images/home/petrus-ornament.svg"
                width={26}
                height={30}
                alt=""
                loading="eager"
                unoptimized
              />
            </Box>
            <Box as="span" sx={style.reservations.line} />
          </Flex>
          <Box sx={style.reservations.form}>
            <ReservationForm locale={locale} />
          </Box>
        </Box>
      </Box>
      <ReservationBanner showAction={false} />
    </>
  );
}

const style = {
  reservations: {
    section: {
      padding: '5%',
      minHeight: '30vh',
      color: 'shell.text',
      fontFamily: 'heading',
      backgroundColor: 'shell.footer',
      backgroundImage: 'url("/images/reservations/Petrus-pozadina.jpg")',
    },
    content: { padding: '10px' },
    heading: {
      fontFamily: 'heading',
      fontSize: '40px',
      fontWeight: '400',
      lineHeight: '1.2',
      letterSpacing: '5px',
      textAlign: 'center',
      paddingBottom: '4%',
      marginBottom: '20px',
      '@media (max-width: 1024px)': { padding: '3%' },
      '@media (max-width: 640px)': {
        fontSize: '30px',
        padding: '5% 0 7%',
        overflowWrap: 'anywhere',
      },
    },
    introduction: {
      textAlign: 'center',
      fontSize: '17px',
      lineHeight: '1.5',
      fontWeight: '400',
      paddingBottom: '3%',
      marginBottom: '20px',
      '@media (max-width: 1024px)': { fontSize: '15px' },
      '@media (max-width: 640px)': { fontSize: '14px' },
    },
    paragraph: { lineHeight: '1.5', marginBottom: '1.5em', '&:last-child': { marginBottom: '0' } },
    ornament: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: '10px',
      width: '30%',
      margin: '0 auto 20px',
      paddingBlock: '15px',
      '@media (max-width: 1024px)': { width: '50%' },
      '@media (max-width: 640px)': { width: '75%', marginBottom: 'calc(20px + 5%)' },
    },
    line: { height: '1px', flex: '1', bg: 'shell.gold' },
    emblem: { width: '25.4px', height: '30px' },
    form: {
      padding: '3% 20% 5%',
      '@media (max-width: 1024px)': { padding: '5px' },
      '@media (max-width: 640px)': { padding: '0 2% 10%' },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
