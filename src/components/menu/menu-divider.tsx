import Image from 'next/image';

import { Box, Flex, type SystemStyleObject } from '@/components/ui/chakra';

export function MenuDivider({
  compact = false,
  flush = false,
}: {
  compact?: boolean;
  flush?: boolean;
}) {
  return (
    <Flex
      sx={compact ? style.divider.compact : flush ? style.divider.flush : style.divider.root}
      aria-hidden="true"
    >
      <Box sx={style.divider.line} />
      <Image src="/images/breakfast/breakfast-ornament.svg" width={25} height={25} alt="" />
      <Box sx={style.divider.line} />
    </Flex>
  );
}

const style = {
  divider: {
    root: {
      alignItems: 'center',
      gap: '12px',
      padding: '10px 20px',
      margin: '13px 0 20px 30px',
      '@media (max-width: 640px)': { marginInline: '0', paddingInline: '10px' },
    },
    flush: {
      alignItems: 'center',
      gap: '12px',
      padding: '10px 20px 10px 50px',
      '@media (max-width: 1199px)': { paddingInline: '20px' },
      '@media (max-width: 640px)': { paddingInline: '10px' },
    },
    compact: { alignItems: 'center', gap: '12px', width: '70%', margin: '3px auto' },
    line: { flex: '1', height: '1px', background: 'currentColor', opacity: '0.5' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
