import type { ReactNode } from 'react';

import { Box, Grid, type SystemStyleObject } from '@/components/ui/chakra';
import { barSerif } from '@/theme/bar-font';

import { MenuSidebar } from './menu-sidebar';

export function MenuLayout({ children }: { children: ReactNode }) {
  return (
    <Grid sx={style.menu.layout} className={barSerif.variable} data-component="menu-layout">
      <Box as="aside" sx={style.menu.sidebar}>
        <MenuSidebar />
      </Box>
      <Box as="section" sx={style.menu.content}>
        {children}
      </Box>
    </Grid>
  );
}

const style = {
  menu: {
    layout: {
      gridTemplateColumns: '25% minmax(0, 1fr)',
      background: 'shell.gallery',
      fontFamily: 'var(--font-petrus-bar-serif), Georgia, serif',
      '@media (max-width: 1199px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
    },
    sidebar: {
      backgroundColor: 'shell.footer',
      backgroundImage: 'url("/images/home/Petrus-pozadina.jpg")',
      color: 'shell.text',
      boxShadow: '0 0 10px 3px var(--petrus-colors-shell-shadowStrong)',
      zIndex: '1',
      '@media (max-width: 1199px)': { display: 'none' },
    },
    content: { minWidth: '0', paddingBottom: '30px' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
