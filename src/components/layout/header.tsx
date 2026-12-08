import { getTranslations } from 'next-intl/server';

import { NavigationLink } from '@/components/shared/navigation-link';
import { Box, Flex, Link, type SystemStyleObject } from '@/components/ui/chakra';
import { navigation, restaurant } from '@/config/site';

import { Brand } from './brand';
import { LanguageSwitcher } from './language-switcher';
import { MobileDrawer } from './mobile-drawers';

export async function Header() {
  const t = await getTranslations('Shell');

  return (
    <>
      <Link href="#main-content" sx={style.header.skip}>
        {t('skip')}
      </Link>
      <Box as="header" sx={style.header.root}>
        <Flex sx={style.header.inner}>
          <Box sx={style.header.mobile}>
            <MobileDrawer kind="food" />
          </Box>
          <Brand />
          <Flex sx={style.header.desktop}>
            <Flex as="nav" sx={style.header.navigation} aria-label={t('navigation')}>
              {navigation.map((item) =>
                item.key === 'order' ? (
                  <Link key={item.key} href={restaurant.orderUrl} sx={style.header.link}>
                    {t(item.key)}
                  </Link>
                ) : (
                  <Link key={item.key} asChild sx={style.header.link}>
                    <NavigationLink href={item.href}>{t(item.key)}</NavigationLink>
                  </Link>
                ),
              )}
            </Flex>
            <LanguageSwitcher />
            <Link asChild sx={style.header.reservation}>
              <NavigationLink href="/reservations">{t('reservations')}</NavigationLink>
            </Link>
          </Flex>
          <Box sx={style.header.mobile}>
            <MobileDrawer kind="navigation" />
          </Box>
        </Flex>
      </Box>
    </>
  );
}

const style = {
  header: {
    root: {
      position: 'sticky',
      top: '0',
      zIndex: '20',
      background: 'var(--petrus-colors-shell-header)',
      color: 'var(--petrus-colors-shell-text)',
      boxShadow: '0 4px 10px var(--petrus-colors-shell-shadow)',
    },
    inner: {
      minHeight: '90px',
      maxWidth: '1400px',
      margin: 'auto',
      padding: '11px 28px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '32px',
      '@media (min-width: 1200px) and (max-width: 1279px)': { gap: '16px' },
      '@media (max-width: 1199px)': {
        minHeight: '74px',
        padding: '10px 18px',
        gap: '12px',
      },
      '@media (max-width: 599px)': {
        paddingInline: '18px',
      },
    },
    mobile: {
      display: 'none',
      '@media (max-width: 1199px)': {
        display: 'block',
      },
    },
    desktop: {
      flex: '1',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '24px',
      marginLeft: 'clamp(0px, calc(30vw - 360px), 72px)',
      '@media (min-width: 1200px) and (max-width: 1279px)': { gap: '8px' },
      '@media (max-width: 1199px)': {
        display: 'none',
      },
    },
    navigation: {
      display: 'flex',
      alignItems: 'center',
      gap: '0',
    },
    link: {
      position: 'relative',
      display: 'block',
      padding: '13px 15px',
      fontFamily: 'var(--petrus-fonts-heading)',
      fontSize: '14px',
      lineHeight: '14px',
      letterSpacing: '1px',
      textTransform: 'uppercase',
      whiteSpace: 'nowrap',
      _after: {
        content: '""',
        position: 'absolute',
        bottom: '0',
        left: '0',
        width: '100%',
        height: '1px',
        background: 'shell.gold',
        opacity: '0',
        pointerEvents: 'none',
        transition: 'opacity 0.3s ease',
      },
      _hover: { color: 'shell.gold', _after: { opacity: '1' } },
      _focusVisible: { color: 'shell.gold', _after: { opacity: '1' } },
      '&[aria-current="page"]': { color: 'shell.gold', _after: { opacity: '1' } },
    },
    reservation: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '5px 24px',
      border: '1px solid transparent',
      background: 'transparent',
      fontFamily: 'var(--petrus-fonts-heading)',
      fontSize: '14px',
      lineHeight: '14px',
      letterSpacing: '1px',
      textTransform: 'uppercase',
      whiteSpace: 'nowrap',
      color: 'shell.gold',
      _hover: { color: 'shell.text', borderColor: 'shell.text' },
      _focusVisible: { color: 'shell.text', borderColor: 'shell.text' },
    },
    skip: {
      position: 'fixed',
      top: '10px',
      left: '16px',
      transform: 'translateY(-160%)',
      zIndex: '2000',
      padding: '12px 18px',
      background: 'var(--petrus-colors-bg)',
      color: 'var(--petrus-colors-fg)',
      _focus: {
        transform: 'translateY(0)',
      },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
