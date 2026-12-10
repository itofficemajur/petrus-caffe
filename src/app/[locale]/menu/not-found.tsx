'use client';
import { useTranslations } from 'next-intl';

import { Box, Heading, Link, type SystemStyleObject, Text } from '@/components/ui/chakra';
import { Link as LocaleLink } from '@/i18n/navigation';

export default function MenuNotFound() {
  const t = useTranslations('NotFound');

  return (
    <Box sx={style.menu.content}>
      <Heading as="h1">{t('title')}</Heading>
      <Text>{t('description')}</Text>
      <Link asChild>
        <LocaleLink href="/">{t('home')}</LocaleLink>
      </Link>
    </Box>
  );
}
const style = {
  menu: {
    content: { padding: '48px 24px' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
