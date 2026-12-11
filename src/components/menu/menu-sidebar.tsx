'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { Box, Flex, Heading, Link, type SystemStyleObject } from '@/components/ui/chakra';
import { restaurant } from '@/config/site';

import { MenuNavigation } from './menu-navigation';

export function MenuSidebar() {
  const t = useTranslations('Shell');

  return (
    <Box sx={style.sidebar.root} data-component="menu-sidebar">
      <Heading as="h2" sx={style.sidebar.title}>
        {t('food')}
      </Heading>
      <SidebarDivider />
      <MenuNavigation />
      <SidebarDivider />
      <Link href={restaurant.orderUrl} sx={style.sidebar.order}>
        {t('order')}
      </Link>
    </Box>
  );
}

function SidebarDivider() {
  return (
    <Flex sx={style.sidebar.divider} aria-hidden="true">
      <Box sx={style.sidebar.line} />
      <Box asChild sx={style.sidebar.ornament}>
        <Image
          src="/images/menu/sidebar-ornament.svg"
          alt=""
          width={18}
          height={18}
          loading="eager"
        />
      </Box>
      <Box sx={style.sidebar.line} />
    </Flex>
  );
}

const style = {
  sidebar: {
    root: {
      position: 'sticky',
      top: '90px',
      padding: '30px 10px 0',
      textAlign: 'center',
      fontFamily: 'var(--font-petrus-menu-serif), var(--font-petrus-serif), Georgia, serif',
    },
    title: {
      fontSize: '30px',
      fontWeight: '400',
      lineHeight: '36px',
      letterSpacing: '2px',
      textTransform: 'uppercase',
      color: 'shell.gold',
    },
    divider: { alignItems: 'center', gap: '8px', paddingBlock: '5px' },
    ornament: { width: '18px', height: '18px', objectFit: 'contain', flexShrink: '0' },
    line: { flex: '1', height: '1px', background: 'shell.gold' },
    order: {
      display: 'block',
      fontSize: '16px',
      lineHeight: '16px',
      fontWeight: '400',
      textTransform: 'uppercase',
      padding: '8px',
      _hover: { color: 'shell.gold' },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
