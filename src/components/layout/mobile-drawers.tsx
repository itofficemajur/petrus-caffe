'use client';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { NavigationLink } from '@/components/shared/navigation-link';
import {
  Box,
  Button,
  CloseButton,
  Drawer,
  Flex,
  Link,
  Portal,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import { navigation, restaurant } from '@/config/site';

import { LanguageSwitcher } from './language-switcher';

export function MobileDrawer({ kind }: { kind: 'food' | 'navigation' }) {
  const t = useTranslations('Shell');
  const [open, setOpen] = useState(false);
  const isFood = kind === 'food';
  // A mobile overlay must not remain open after switching to the desktop layout.
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1200px)');
    const closeOnDesktop = () => {
      if (media.matches) {
        setOpen(false);
      }
    };
    media.addEventListener('change', closeOnDesktop);

    return () => media.removeEventListener('change', closeOnDesktop);
  }, []);

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      placement={isFood ? 'start' : 'end'}
      size="sm"
      lazyMount
      unmountOnExit
    >
      <Drawer.Trigger asChild>
        <Button
          type="button"
          sx={style.drawer.trigger}
          aria-label={t(isFood ? 'openFood' : 'openNavigation')}
        >
          <Box as="span" sx={style.drawer.artCrop} aria-hidden="true">
            <Box asChild sx={style.drawer.art}>
              <Image
                src={`/images/home/Petrus-mobile-${isFood ? 'jelovnik' : 'meni'}.png`}
                width={isFood ? 188 : 189}
                height={263}
                alt=""
                aria-hidden="true"
              />
            </Box>
          </Box>
          <Text as="span" sx={style.drawer.label}>
            {t(isFood ? 'food' : 'menu')}
          </Text>
        </Button>
      </Drawer.Trigger>
      <Portal>
        <Drawer.Backdrop sx={style.drawer.backdrop} />
        <Drawer.Positioner>
          <Drawer.Content sx={style.drawer.content}>
            <Drawer.Header>
              <Drawer.Title sx={style.drawer.title}>
                {t(isFood ? 'food' : 'navigation')}
              </Drawer.Title>
              <Drawer.CloseTrigger asChild>
                <CloseButton type="button" sx={style.drawer.close} aria-label={t('close')} />
              </Drawer.CloseTrigger>
            </Drawer.Header>
            <Drawer.Body>
              <Flex
                as="nav"
                sx={style.drawer.navigation}
                aria-label={t(isFood ? 'food' : 'navigation')}
              >
                {(isFood
                  ? navigation.filter((item) => item.key === 'food' || item.key === 'bar')
                  : navigation
                ).map((item) =>
                  item.key === 'order' ? (
                    <Link
                      key={item.key}
                      href={restaurant.orderUrl}
                      sx={style.drawer.link}
                      onClick={() => setOpen(false)}
                    >
                      {t(item.key)}
                    </Link>
                  ) : (
                    <Link key={item.key} asChild sx={style.drawer.link}>
                      <NavigationLink href={item.href} onClick={() => setOpen(false)}>
                        {t(item.key)}
                      </NavigationLink>
                    </Link>
                  ),
                )}
                {!isFood && (
                  <Link asChild sx={style.drawer.reservation}>
                    <NavigationLink href="/reservations" onClick={() => setOpen(false)}>
                      {t('reservations')}
                    </NavigationLink>
                  </Link>
                )}
              </Flex>
              {isFood ? (
                <Text sx={style.drawer.description}>{t('foodPending')}</Text>
              ) : (
                <LanguageSwitcher onNavigate={() => setOpen(false)} />
              )}
            </Drawer.Body>
            <Drawer.Footer>
              <Link sx={style.drawer.phone} href={restaurant.phoneHref}>
                {restaurant.phone}
              </Link>
            </Drawer.Footer>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );
}

const style = {
  drawer: {
    trigger: {
      color: 'var(--petrus-colors-shell-gold)',
      border: 'none',
      background: 'transparent',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '3px',
      fontSize: '7px',
      lineHeight: '1',
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
      _hover: {
        color: 'var(--petrus-colors-shell-hover)',
      },
    },
    artCrop: {
      display: 'block',
      width: '40px',
      height: '40px',
      overflow: 'hidden',
    },
    art: {
      display: 'block',
      width: '40px',
      height: 'auto',
    },
    label: {
      fontSize: 'inherit',
      lineHeight: 'inherit',
    },
    backdrop: {
      background: 'var(--petrus-colors-shell-backdrop)',
      '&[data-state]': {
        animationDuration: '0.3s',
        animationTimingFunction: 'ease',
      },
    },
    content: {
      fontFamily: 'var(--petrus-fonts-heading)',
      maxWidth: 'min(88vw, 400px)',
      bg: 'shell.header',
      color: 'shell.text',
      '&[data-state]': {
        animationDuration: '0.3s',
        animationTimingFunction: 'ease',
      },
    },
    title: {
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      color: 'var(--petrus-colors-shell-gold)',
      paddingBlock: '8px',
    },
    close: {
      position: 'absolute',
      right: '16px',
      top: '12px',
      width: '44px',
      height: '44px',
      font: '32px Arial, sans-serif',
      color: 'var(--petrus-colors-shell-text)',
      border: '1px solid var(--petrus-colors-shell-gold)',
      _hover: {
        color: 'var(--petrus-colors-shell-gold)',
      },
    },
    navigation: {
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      paddingBlock: '24px',
    },
    link: {
      padding: '12px 4px',
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      borderBottom: '1px solid var(--petrus-colors-shell-gold)',
      _hover: {
        color: 'shell.gold',
      },
      '&[aria-current="page"]': { color: 'shell.gold' },
    },
    reservation: {
      padding: '12px 4px',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      borderBottom: '1px solid var(--petrus-colors-shell-gold)',
      fontFamily: 'var(--petrus-fonts-heading)',
      fontSize: '14px',
      whiteSpace: 'nowrap',
      color: 'var(--petrus-colors-shell-gold)',
      _hover: {
        color: 'var(--petrus-colors-shell-hover)',
      },
    },
    description: {
      marginTop: '24px',
      fontFamily: 'var(--petrus-fonts-body)',
      fontSize: '14px',
    },
    phone: {
      _hover: {
        color: 'shell.gold',
      },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
