'use client';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { LuPhone } from 'react-icons/lu';

import { MenuNavigation } from '@/components/menu/menu-navigation';
import { NavigationLink } from '@/components/shared/navigation-link';
import { OrnamentalDivider } from '@/components/shared/ornamental-divider';
import {
  Box,
  Button,
  CloseButton,
  Drawer,
  Flex,
  Icon,
  Link,
  Portal,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import { navigation, restaurant } from '@/config/site';
import type { MenuRouteTranslations } from '@/lib/menu/navigation';

import { LanguageSwitcher } from './language-switcher';

export function MobileDrawer({
  kind,
  menuTranslations,
}: {
  kind: 'food' | 'navigation';
  menuTranslations?: MenuRouteTranslations;
}) {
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
          data-component="mobile-drawer-trigger"
          data-drawer-kind={kind}
          sx={style.drawer.trigger}
          aria-label={t(isFood ? 'openFood' : 'openNavigation')}
        >
          <Box as="span" sx={style.drawer.artCrop} aria-hidden="true">
            <Box asChild sx={style.drawer.art}>
              <Image
                src={`/images/home/Petrus-mobile-${isFood ? 'jelovnik' : 'meni'}.png`}
                width={isFood ? 188 : 189}
                height={263}
                loading="eager"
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
          <Drawer.Content sx={style.drawer.content} data-component="mobile-drawer">
            <Drawer.Header sx={style.drawer.header} data-slot="mobile-drawer-header">
              <Drawer.Title sx={style.drawer.title}>
                {t(isFood ? 'food' : 'navigation')}
              </Drawer.Title>
              <Drawer.CloseTrigger asChild>
                <CloseButton type="button" sx={style.drawer.close} aria-label={t('close')} />
              </Drawer.CloseTrigger>
            </Drawer.Header>
            <Box sx={style.drawer.separator}>
              <OrnamentalDivider tone="gold" />
            </Box>
            <Drawer.Body sx={style.drawer.body} data-slot="mobile-drawer-body">
              <Flex
                as="nav"
                sx={style.drawer.navigation}
                aria-label={t(isFood ? 'food' : 'navigation')}
              >
                {(isFood ? [] : navigation).map((item) =>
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
                <MenuNavigation onNavigate={() => setOpen(false)} />
              ) : (
                <LanguageSwitcher
                  onNavigate={() => setOpen(false)}
                  menuTranslations={menuTranslations}
                />
              )}
            </Drawer.Body>
            <Box sx={style.drawer.separator}>
              <OrnamentalDivider tone="gold" />
            </Box>
            <Drawer.Footer sx={style.drawer.footer} data-slot="mobile-drawer-footer">
              <Link sx={style.drawer.phone} href={restaurant.phoneHref}>
                <Icon asChild sx={style.drawer.phoneIcon} aria-hidden="true">
                  <LuPhone />
                </Icon>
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
      '--mobile-art-width': 'clamp(40px, 7.5vw, 75px)',
      minWidth: '44px',
      minHeight: '44px',
      color: 'var(--petrus-colors-shell-gold)',
      border: 'none',
      background: 'transparent',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '3px',
      fontSize: 'clamp(7px, 1.35vw, 13.5px)',
      lineHeight: '1',
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
    },
    artCrop: {
      display: 'block',
      width: 'var(--mobile-art-width)',
      height: 'calc(var(--mobile-art-width) * 0.94)',
      overflow: 'hidden',
    },
    art: {
      display: 'block',
      width: 'var(--mobile-art-width)',
      height: 'auto',
      // The original artwork includes top spacing and a Serbian label below the square.
      marginTop: 'calc(var(--mobile-art-width) * -0.202)',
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
      '--drawer-inset': 'clamp(16px, 4vw, 24px)',
      fontFamily: 'var(--petrus-fonts-heading)',
      fontSize: '16px',
      lineHeight: '1.5',
      maxWidth: 'min(88vw, 400px)',
      bg: 'shell.header',
      color: 'shell.text',
      '&[data-state]': {
        animationDuration: '0.3s',
        animationTimingFunction: 'ease',
      },
    },
    header: {
      padding: '16px var(--drawer-inset) 8px',
      flexShrink: '0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '16px',
    },
    separator: { padding: '8px var(--drawer-inset)', flexShrink: '0' },
    body: {
      paddingInline: 'var(--drawer-inset)',
      minHeight: '0',
      overflowY: 'auto',
      flex: '1',
    },
    footer: {
      padding: '16px var(--drawer-inset) max(16px, env(safe-area-inset-bottom))',
      flexShrink: '0',
    },
    title: {
      flex: '1',
      minWidth: '0',
      fontSize: '20px',
      fontWeight: '600',
      lineHeight: '1.4',
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      color: 'var(--petrus-colors-shell-gold)',
      paddingBlock: '8px',
    },
    close: {
      position: 'static',
      flexShrink: '0',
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
      fontSize: '16px',
      fontWeight: '400',
      lineHeight: '1.5',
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
      fontSize: '16px',
      fontWeight: '400',
      lineHeight: '1.5',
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
      display: 'inline-flex',
      alignItems: 'center',
      gap: '12px',
      minHeight: '48px',
      fontSize: 'clamp(16px, 4vw, 18px)',
      fontWeight: '400',
      lineHeight: '1.3',
      whiteSpace: 'nowrap',
      _hover: {
        color: 'shell.gold',
      },
    },
    phoneIcon: {
      color: 'shell.gold',
      width: '20px',
      height: '20px',
      flexShrink: '0',
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
