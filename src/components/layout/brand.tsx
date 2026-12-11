import Image from 'next/image';

import { Box, Flex, Link, type SystemStyleObject } from '@/components/ui/chakra';
import { Link as LocaleLink } from '@/i18n/navigation';

export function Brand({ large = false }: { large?: boolean }) {
  return (
    <Link asChild sx={large ? style.brand.footer : style.brand.header}>
      <LocaleLink href="/" aria-label="Petrus Caffe Gallery Bar">
        <Box asChild sx={style.brand.image}>
          <Image
            src="/images/home/Petrus-logo-yellow.png"
            width={1181}
            height={530}
            loading="eager"
            sizes={
              large
                ? '(max-width: 640px) 80vw, (max-width: 1024px) 40vw, 20vw'
                : '(max-width: 479px) 108px, (max-width: 1066px) 22.5vw, (max-width: 1199px) 240px, 150px'
            }
            alt="Petrus Caffe Gallery Bar"
          />
        </Box>
      </LocaleLink>
    </Link>
  );
}
export function Ornament({
  variant = 'default',
}: {
  variant?: 'default' | 'footerContact' | 'footerHours' | 'footerNavigation';
}) {
  return (
    <Flex as="span" sx={style.ornament[variant]} aria-hidden="true">
      <Box as="span" sx={style.ornament.line} />
      <Box asChild sx={variant === 'default' ? style.ornament.icon : style.ornament.footerIcon}>
        <Image
          src="/images/home/petrus-ornament.svg"
          width={22}
          height={26}
          alt=""
          loading="eager"
          unoptimized
        />
      </Box>
      <Box as="span" sx={style.ornament.line} />
    </Flex>
  );
}

const style = {
  brand: {
    header: {
      display: 'block',
      width: '150px',
      flexShrink: '0',
      '@media (max-width: 1199px)': {
        width: 'clamp(108px, 22.5vw, 240px)',
      },
      _hover: {
        opacity: '0.8',
      },
    },
    footer: { display: 'block', width: '80%', flexShrink: '0', _hover: { opacity: '0.8' } },
    image: {
      display: 'block',
      width: '100%',
      height: 'auto',
    },
  },
  ornament: {
    default: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: '10px',
      color: 'var(--petrus-colors-shell-gold)',
      fontSize: '27px',
      margin: '4px auto 32px',
      maxWidth: '200px',
    },
    icon: { width: '22px', height: '26px' },
    footerIcon: { width: '20px', height: '20px', objectFit: 'contain' },
    footerContact: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: '10px',
      color: 'shell.gold',
      width: '45%',
      '@media (max-width: 1024px)': { width: '75%' },
      margin: '-0.6px auto 20px',
      paddingBlock: '8px',
    },
    footerHours: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: '7px',
      color: 'shell.gold',
      width: '45%',
      '@media (max-width: 1024px)': { width: '75%' },
      margin: '-5.6px auto 20px',
      paddingBlock: '15px',
    },
    footerNavigation: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: '8px',
      color: 'shell.gold',
      width: '45%',
      '@media (max-width: 1024px)': { width: '75%' },
      margin: '-4.6px auto 20px',
      paddingBlock: '15px',
    },
    line: {
      height: '1px',
      flex: '1',
      background: 'currentColor',
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
