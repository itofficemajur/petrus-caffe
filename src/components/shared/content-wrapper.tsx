import type { ReactNode } from 'react';

import { Box, type SystemStyleObject } from '@/components/ui/chakra';

export function ContentWrapper({
  children,
  variant = 'page',
}: {
  children: ReactNode;
  variant?: 'page' | 'price-list';
}) {
  return (
    <Box sx={variant === 'price-list' ? style.content.priceList : style.content.page}>
      {children}
    </Box>
  );
}

const style = {
  content: {
    page: {
      minWidth: '0',
      paddingInline: '20px',
      '@media (max-width: 640px)': { paddingInline: '10px' },
    },
    priceList: {
      width: '79.333333%',
      marginLeft: '10%',
      padding: '30px 10px 0',
      '& > article:last-child': { marginBottom: '0' },
      '@media (max-width: 640px)': { width: '100%', marginLeft: '0', padding: '30px 10px 0' },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
