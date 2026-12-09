'use client';
import { useTranslations } from 'next-intl';

import { Box, type SystemStyleObject, Text } from '@/components/ui/chakra';

export default function MenuLoading() {
  const t = useTranslations('Menu');

  return (
    <Box sx={style.loading.root}>
      <Text role="status" aria-live="polite">
        {t('loading')}
      </Text>
    </Box>
  );
}
const style = { loading: { root: { padding: '48px 24px' } } } satisfies Record<
  string,
  Record<string, SystemStyleObject>
>;
