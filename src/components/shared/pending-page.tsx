import { getTranslations } from 'next-intl/server';

import { Box, Heading, Link, type SystemStyleObject, Text } from '@/components/ui/chakra';
import { Link as LocaleLink } from '@/i18n/navigation';

export async function PendingPage({ title }: { title: string }) {
  const t = await getTranslations('Shell');
  const pending = await getTranslations('Pending');

  return (
    <Box sx={style.page.root}>
      <Text sx={style.page.eyebrow}>PETRUS CAFFE GALLERY BAR</Text>
      <Heading as="h1" sx={style.page.title}>
        {title}
      </Heading>
      <Text sx={style.page.description}>{pending('description')}</Text>
      <Link asChild unstyled={false} variant="primaryAction">
        <LocaleLink href="/contact">{t('contact')}</LocaleLink>
      </Link>
    </Box>
  );
}

const style = {
  page: {
    root: {
      maxWidth: '1160px',
      marginInline: 'auto',
      padding: '48px var(--petrus-spacing-gutter) 64px',
      minHeight: '380px',
      '@media (max-width: 599px)': {
        padding: '32px 20px 48px',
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
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
