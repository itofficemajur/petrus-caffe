import { getTranslations } from 'next-intl/server';

import { NavigationLink } from '@/components/shared/navigation-link';
import { SocialLinks } from '@/components/shared/social-links';
import {
  Box,
  Flex,
  Grid,
  Heading,
  Link,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import { navigation, restaurant } from '@/config/site';

import { Brand, Ornament } from './brand';

export async function Footer() {
  const t = await getTranslations('Shell');

  return (
    <Box as="footer" sx={style.footer.root}>
      <Box sx={style.footer.content}>
        <Grid sx={style.footer.grid}>
          <Flex sx={style.footer.brand}>
            <Brand large />
          </Flex>
          <Box as="section" sx={style.footer.column} id="contact">
            <Heading as="h2" sx={style.footer.heading}>
              {t('contact')}
            </Heading>
            <Ornament variant="footerContact" />
            <SocialLinks />
            <Flex as="address" sx={style.footer.contact}>
              <Link sx={style.footer.contactLink} href={restaurant.phoneHref}>
                {restaurant.phone}
              </Link>
              <Link sx={style.footer.contactLink} href={`mailto:${restaurant.email}`}>
                {restaurant.email}
              </Link>
              <Link
                href={restaurant.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                sx={style.footer.address}
              >
                <Text as="span" sx={style.footer.addressLine}>
                  {restaurant.street}
                </Text>
                <Text as="span" sx={style.footer.addressLine}>
                  {restaurant.city}
                </Text>
                <Text as="span" sx={style.footer.addressLine}>
                  {t('country')}
                </Text>
              </Link>
            </Flex>
          </Box>
          <Box as="section" sx={style.footer.column}>
            <Heading as="h2" sx={style.footer.heading}>
              {t('hours')}
            </Heading>
            <Ornament variant="footerHours" />
            <Box sx={style.footer.hours}>
              <Text sx={style.footer.hoursLine}>{t('weekDays')}</Text>
              <Text sx={style.footer.hoursLine}>{restaurant.hours.week}</Text>
              <Text sx={style.footer.hoursLine}>{t('weekendDays')}</Text>
              <Text sx={style.footer.hoursLine}>{restaurant.hours.weekend}</Text>
            </Box>
          </Box>
          <Box as="section" sx={style.footer.column}>
            <Heading as="h2" sx={style.footer.heading}>
              {t('navigation')}
            </Heading>
            <Ornament variant="footerNavigation" />
            <Flex as="nav" sx={style.footer.navigation} aria-label={t('footerNavigation')}>
              {navigation.map((item) =>
                item.key === 'order' ? (
                  <Link key={item.key} href={restaurant.orderUrl} sx={style.footer.link}>
                    {t(item.key)}
                  </Link>
                ) : (
                  <Link key={item.key} asChild sx={style.footer.link}>
                    <NavigationLink href={item.href}>{t(item.key)}</NavigationLink>
                  </Link>
                ),
              )}
              <Link unstyled={false} variant="footerAction" sx={style.footer.reservation} asChild>
                <NavigationLink href="/reservations">{t('reservations')}</NavigationLink>
              </Link>
            </Flex>
          </Box>
        </Grid>
        <Text sx={style.footer.copyright}>
          © {new Date().getFullYear()} Petrus{' '}
          <Text as="span" aria-hidden="true">
            |
          </Text>{' '}
          <Link asChild sx={style.footer.privacy}>
            <NavigationLink href="/privacy-policy">{t('privacy')}</NavigationLink>
          </Link>
        </Text>
      </Box>
    </Box>
  );
}

const style = {
  footer: {
    root: {
      background: 'shell.footer',
      color: 'shell.text',
      padding: '5% 0 1%',
      fontFamily: 'heading',
      boxShadow: '0 0 10px 5px {colors.shell.shadowStrong}',
      '@media (max-width: 640px)': { padding: '48px 14px 24px' },
    },
    content: { padding: '10px' },
    grid: {
      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      alignItems: 'start',
      paddingInline: '3%',
      gap: '0',
      '@media (max-width: 1024px)': {
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: '48px 16px',
      },
      '@media (max-width: 640px)': {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: '36px',
        padding: '0',
      },
    },
    brand: { justifyContent: 'center', alignItems: 'start', padding: '10px' },
    column: { textAlign: 'center', minWidth: '0', padding: '10px', scrollMarginTop: '30px' },
    heading: {
      textTransform: 'uppercase',
      fontSize: '18px',
      letterSpacing: '4px',
      fontWeight: '500',
      lineHeight: '18px',
      margin: '0',
      overflowWrap: 'anywhere',
    },
    contact: {
      fontStyle: 'normal',
      alignItems: 'center',
      flexDirection: 'column',
      gap: '14.4px',
      fontSize: '14px',
      lineHeight: '21px',
    },
    contactLink: { overflowWrap: 'anywhere', _hover: { color: 'shell.gold' } },
    address: {
      marginTop: '35.4px',
      textTransform: 'uppercase',
      lineHeight: '21px',
      _hover: { color: 'shell.gold' },
    },
    addressLine: { display: 'block', lineHeight: '21px', marginBottom: '14.4px' },
    hours: {
      fontSize: '15px',
      textTransform: 'uppercase',
      lineHeight: '22.5px',
      '@media (max-width: 1024px)': { fontSize: '14px', lineHeight: '21px' },
    },
    hoursLine: { marginBottom: '14.4px', lineHeight: 'inherit' },
    navigation: {
      alignItems: 'center',
      flexDirection: 'column',
      gap: '0',
      fontSize: '14.4px',
      lineHeight: '20px',
      letterSpacing: '2px',
      textTransform: 'uppercase',
    },
    link: {
      color: 'shell.navigationText',
      display: 'block',
      width: '60%',
      paddingBlock: '6px',
      lineHeight: '20px',
      _hover: { color: 'shell.gold' },
      '&[aria-current="page"]': { color: 'shell.gold' },
    },
    reservation: { marginTop: '20px' },
    copyright: {
      textAlign: 'center',
      fontSize: '12px',
      lineHeight: '18px',
      paddingTop: '3%',
      margin: '0 0 14.4px',
      '@media (max-width: 640px)': { paddingTop: '36px' },
    },
    privacy: {
      color: 'shell.gold',
      _hover: { color: 'shell.text' },
      '&[aria-current="page"]': { color: 'shell.gold', _hover: { color: 'shell.gold' } },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
