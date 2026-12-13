import { OrnamentalDivider } from '@/components/shared/ornamental-divider';
import { Box, type SystemStyleObject } from '@/components/ui/chakra';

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
    <Box
      sx={
        compact
          ? style.divider.compact
          : section
            ? style.divider.section
            : flush
              ? style.divider.flush
              : style.divider.root
      }
      data-component="menu-divider"
      data-compact={compact}
      aria-hidden="true"
    >
      <OrnamentalDivider />
    </Box>
  );
}

const style = {
  divider: {
    root: {
      paddingBlock: '10px',
      marginBlock: '13px 20px',
      paddingLeft: '30px',
      '@media (max-width: 1199px)': { paddingLeft: '0' },
    },
    flush: {
      minHeight: '45px',
      padding: '10px 0 10px 30px',
      '@media (max-width: 1199px)': { paddingInline: '0' },
    },
    section: {
      minHeight: '45px',
      padding: '10px 0 10px 28px',
      '@media (max-width: 640px)': { paddingLeft: '0' },
    },
    compact: { width: '70%', height: '26px', margin: '0 auto' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
