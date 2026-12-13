import Image from 'next/image';

import { Box, Flex, type SystemStyleObject } from '@/components/ui/chakra';

export function OrnamentalDivider({ tone = 'default' }: { tone?: 'default' | 'gold' }) {
  return (
    <Flex
      sx={style.divider.root}
      data-component="ornamental-divider"
      data-tone={tone}
      aria-hidden="true"
    >
      <Box sx={style.divider.line} data-slot="divider-line" />
      <Box asChild sx={style.divider.ornament}>
        <Image
          src={
            tone === 'gold'
              ? '/images/menu/sidebar-ornament.svg'
              : '/images/breakfast/breakfast-ornament.svg'
          }
          width={20}
          height={25}
          alt=""
          loading="eager"
        />
      </Box>
      <Box sx={style.divider.line} data-slot="divider-line" />
    </Flex>
  );
}

const style = {
  divider: {
    root: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      width: '100%',
      minWidth: '0',
      '&[data-tone="gold"]': { color: 'shell.gold' },
      '&[data-tone="gold"] > [data-slot="divider-line"]': { opacity: '1' },
    },
    ornament: { width: '20px', height: '25px', objectFit: 'contain', flexShrink: '0' },
    line: { flex: '1', height: '1px', background: 'currentColor', opacity: '0.5' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
