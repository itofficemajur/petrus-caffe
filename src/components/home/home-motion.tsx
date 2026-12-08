'use client';
import { useEffect, useRef } from 'react';

import { Box, type SystemStyleObject } from '@/components/ui/chakra';

export function HomeMotion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element || !('IntersectionObserver' in window)) {
      return;
    }
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.visible = 'true';
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1 },
    );
    const sync = () => {
      observer.disconnect();
      if (preference.matches) {
        delete element.dataset.motionReady;

        return;
      }
      element.dataset.motionReady = 'true';
      element
        .querySelectorAll<HTMLElement>('[data-reveal]')
        .forEach((node) => observer.observe(node));
    };
    sync();
    preference.addEventListener('change', sync);

    return () => {
      observer.disconnect();
      preference.removeEventListener('change', sync);
    };
  }, []);

  return (
    <Box ref={root} sx={style.motion.root} data-component="home-page">
      {children}
    </Box>
  );
}

const style = {
  motion: {
    root: {
      fontFamily: 'var(--petrus-fonts-heading)',
      color: 'var(--petrus-colors-fg)',
      overflow: 'clip',
      '&[data-motion-ready="true"] [data-reveal]': {
        transition:
          'opacity 0.8s ease, transform 0.8s ease, color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
      },
      '&[data-motion-ready="true"] [data-reveal]:not([data-visible="true"]):not(:focus-within)': {
        opacity: '0',
        transform: 'translateY(25px)',
      },
      '&[data-motion-ready="true"] [data-reveal="left"]:not([data-visible="true"]):not(:focus-within)':
        {
          transform: 'translateX(-25px)',
        },
      '&[data-motion-ready="true"] [data-reveal="right"]:not([data-visible="true"]):not(:focus-within)':
        {
          transform: 'translateX(25px)',
        },
      '@media (prefers-reduced-motion: reduce)': {
        '& [data-reveal]': {
          opacity: '1 !important',
          transform: 'none !important',
        },
      },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
