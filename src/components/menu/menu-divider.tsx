import Image from 'next/image';

import { Box, Flex, type SystemStyleObject } from '@/components/ui/chakra';

export function MenuDivider({
  compact = false,
  flush = false,
  section = false,
}: {
  compact?: boolean;
  flush?: boolean;
  section?: boolean;
}) {
  return (
    <Flex
      sx={
        compact
          ? style.divider.compact
          : section
            ? style.divider.section
            : flush
              ? style.divider.flush
              : style.divider.root
      }
      aria-hidden="true"
    >
      <Box sx={style.divider.line} />
      <Image
        src="/images/breakfast/breakfast-ornament.svg"
        width={20}
        height={25}
        alt=""
        loading="eager"
      />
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
      minHeight: '45px',
      alignItems: 'center',
      gap: '12px',
      padding: '10px 20px 10px 50px',
      '@media (max-width: 1199px)': { paddingInline: '20px' },
      '@media (max-width: 640px)': { paddingInline: '10px' },
    },
    section: {
      minHeight: '45px',
      alignItems: 'center',
      gap: '12px',
      padding: '10px 0 10px 28px',
      '@media (max-width: 640px)': { paddingLeft: '0' },
    },
    compact: { alignItems: 'center', gap: '12px', width: '70%', height: '26px', margin: '0 auto' },
    line: { flex: '1', height: '1px', background: 'currentColor', opacity: '0.5' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
