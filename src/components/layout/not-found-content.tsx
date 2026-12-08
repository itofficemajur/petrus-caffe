import { getTranslations } from 'next-intl/server';

import { Box, Heading, Link, type SystemStyleObject, Text } from '@/components/ui/chakra';
import { Link as LocaleLink } from '@/i18n/navigation';

export async function NotFoundContent() {
  const t = await getTranslations('NotFound');

  return (
    <Box sx={style.notFound.root}>
      <Text sx={style.notFound.eyebrow} aria-hidden="true">
        404
      </Text>
      <Heading as="h1" sx={style.notFound.title}>
        {t('title')}
      </Heading>
      <Text sx={style.notFound.description}>{t('description')}</Text>
      <Link unstyled={false} variant="primaryAction" asChild sx={style.notFound.home}>
        <LocaleLink href="/">{t('home')}</LocaleLink>
      </Link>
    </Box>
  );
}

const style = {
  notFound: {
    root: {
      maxWidth: '1160px',
      marginInline: 'auto',
      padding: '48px var(--petrus-spacing-gutter) 64px',
      '@media (max-width: 599px)': {
        padding: '32px 20px 48px',
        minHeight: '55svh',
      },
    },
    eyebrow: {
      fontSize: '0.75rem',
      letterSpacing: '0.2em',
      color: 'var(--petrus-colors-accent-fg)',
      marginBlock: '0 28px',
    },
    title: {
      fontSize: 'clamp(2rem, 4vw, 3.5rem)',
      fontWeight: '500',
      lineHeight: '1.15',
      marginBlock: '0 24px',
    },
    description: {
      marginBlock: '0 28px',
      lineHeight: '1.7',
    },
    home: {},
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
