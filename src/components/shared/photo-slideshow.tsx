'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

import { Box, type SystemStyleObject } from '@/components/ui/chakra';

export function PhotoSlideshow({
  images,
  imageAlts,
  label,
}: {
  images: readonly string[];
  imageAlts: readonly string[];
  label: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [{ active, previous }, setSlide] = useState<{ active: number; previous: number | null }>({
    active: 0,
    previous: null,
  });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReduced(preference.matches);
    const syncVisibility = () => setHidden(document.hidden);
    syncMotion();
    syncVisibility();
    preference.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncVisibility);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.15,
    });
    if (root.current) {
      observer.observe(root.current);
    }

    return () => {
      preference.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', syncVisibility);
      observer.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!visible || hovered || focused || reduced || hidden || images.length < 2) {
      return;
    }
    const timer = window.setInterval(
      () =>
        setSlide((current) => ({
          active: (current.active + 1) % images.length,
          previous: current.active,
        })),
      3000,
    );

    return () => window.clearInterval(timer);
  }, [visible, hovered, focused, reduced, hidden, images.length]);

  return (
    <Box
      ref={root}
      sx={style.slideshow.root}
      data-component="photo-slideshow"
      role="group"
      aria-label={label}
      data-paused={hovered || focused || reduced || hidden || !visible}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false);
        }
      }}
    >
      {images.map((src, index) => (
        <Box
          key={src}
          sx={style.slideshow.slide}
          data-slot="slide"
          data-active={active === index}
          data-outgoing={previous === index}
          aria-hidden={active !== index}
        >
          <Box asChild sx={style.slideshow.image} data-slot="image">
            <Image
              src={src}
              alt={imageAlts[index] ?? label}
              fill
              loading="eager"
              fetchPriority={index > 0 ? 'low' : undefined}
              sizes="(max-width: 640px) 100vw, 50vw"
            />
          </Box>
        </Box>
      ))}
    </Box>
  );
}

const style = {
  slideshow: {
    root: {
      position: 'relative',
      minWidth: '0',
      height: '720px',
      alignSelf: 'center',
      overflow: 'hidden',
      isolation: 'isolate',
      background: 'var(--petrus-colors-shell-header)',
      '@media (max-width: 1024px)': {
        height: '60vw',
      },
      '@media (max-width: 640px)': {
        height: '53svh',
      },
      '&[data-paused="true"] [data-slot="image"]': {
        animationPlayState: 'paused',
      },
    },
    slide: {
      position: 'absolute',
      inset: '0',
      opacity: '0',
      transition: 'opacity 1.8s ease-in-out',
      '&[data-active="true"]': {
        opacity: '1',
      },
      '&[data-active="true"] [data-slot="image"], &[data-outgoing="true"] [data-slot="image"]': {
        animation: 'petrusPhotoZoom 5s linear both',
      },
    },
    image: {
      objectFit: 'cover',
      transform: 'scale(1.05)',
      '@media (prefers-reduced-motion: reduce)': {
        animation: 'none !important',
        transform: 'none',
      },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
