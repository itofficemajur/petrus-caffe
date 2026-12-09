'use client';
import { useTranslations } from 'next-intl';

import { MenuNavigation } from '@/components/menu/menu-navigation';
import { Box, Grid, Heading, Link, type SystemStyleObject, Text } from '@/components/ui/chakra';
import { Link as LocaleLink } from '@/i18n/navigation';

export default function MenuNotFound() {
  const t = useTranslations('NotFound');

  return (
    <Grid sx={style.menu.layout}>
      <Box as="aside" sx={style.menu.sidebar}>
        <MenuNavigation />
      </Box>
      <Box>
        <Heading as="h1">{t('title')}</Heading>
        <Text>{t('description')}</Text>
        <Link asChild>
          <LocaleLink href="/">{t('home')}</LocaleLink>
        </Link>
      </Box>
    </Grid>
  );
}
const style = {
  menu: {
    layout: {
      maxWidth: '1400px',
      margin: 'auto',
      padding: '48px 24px',
      gap: '48px',
      gridTemplateColumns: '260px minmax(0, 1fr)',
      '@media (max-width: 1199px)': { gridTemplateColumns: 'minmax(0, 1fr)', padding: '32px 20px' },
    },
    sidebar: {
      color: 'shell.text',
      background: 'shell.header',
      padding: '20px',
      alignSelf: 'start',
      '@media (max-width: 1199px)': { display: 'none' },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
