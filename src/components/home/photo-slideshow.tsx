'use client';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { LuChevronLeft, LuChevronRight, LuPause, LuPlay } from 'react-icons/lu';

import { Box, Flex, Icon, IconButton, type SystemStyleObject } from '@/components/ui/chakra';

export function PhotoSlideshow({ images, label }: { images: readonly string[]; label: string }) {
  const t = useTranslations('Home');
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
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
    if (!visible || paused || hovered || focused || reduced || hidden || images.length < 2) {
      return;
    }
    const timer = window.setInterval(
      () => setActive((current) => (current + 1) % images.length),
      10000,
    );

    return () => window.clearInterval(timer);
  }, [visible, paused, hovered, focused, reduced, hidden, images.length]);
  function change(direction: number) {
    setPaused(true);
    setActive((current) => (current + direction + images.length) % images.length);
  }

  return (
    <Box
      ref={root}
      sx={style.slideshow.root}
      data-component="photo-slideshow"
      role="group"
      aria-label={label}
      data-paused={paused || hovered || focused || reduced || hidden || !visible}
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
          aria-hidden={active !== index}
        >
          <Box asChild sx={style.slideshow.image} data-slot="image">
            <Image src={src} alt={active === index ? label : ''} fill sizes="50vw" />
          </Box>
        </Box>
      ))}
      <Flex sx={style.slideshow.controls} data-slot="controls">
        <IconButton
          sx={style.slideshow.button}
          type="button"
          onClick={() => change(-1)}
          aria-label={t('previousPhoto')}
        >
          <Icon asChild sx={style.slideshow.icon}>
            <LuChevronLeft />
          </Icon>
        </IconButton>
        {!reduced && (
          <IconButton
            sx={style.slideshow.button}
            type="button"
            onClick={() => setPaused((current) => !current)}
            aria-label={t(paused ? 'resumePhotos' : 'pausePhotos')}
            aria-pressed={paused}
          >
            <Icon asChild sx={style.slideshow.icon}>
              {paused ? <LuPlay /> : <LuPause />}
            </Icon>
          </IconButton>
        )}
        <IconButton
          sx={style.slideshow.button}
          type="button"
          onClick={() => change(1)}
          aria-label={t('nextPhoto')}
        >
          <Icon asChild sx={style.slideshow.icon}>
            <LuChevronRight />
          </Icon>
        </IconButton>
      </Flex>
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
      '&:hover [data-slot="controls"], &:focus-within [data-slot="controls"]': {
        opacity: '1',
      },
      '&[data-paused="true"] [data-slot="image"]': {
        animationPlayState: 'paused',
      },
    },
    slide: {
      position: 'absolute',
      inset: '0',
      opacity: '0',
      transition: 'opacity 1s ease',
      '&[data-active="true"]': {
        opacity: '1',
      },
      '&[data-active="true"] [data-slot="image"]': {
        animation: 'petrusPhotoZoom 12s linear both',
      },
    },
    image: {
      objectFit: 'cover',
      transform: 'scale(1.15)',
      '@media (prefers-reduced-motion: reduce)': {
        animation: 'none !important',
      },
    },
    controls: {
      position: 'absolute',
      zIndex: '3',
      bottom: '16px',
      right: '16px',
      display: 'flex',
      gap: '4px',
      opacity: '0',
      transition: 'opacity 0.3s ease',
      '@media (max-width: 640px)': {
        bottom: '8px',
        right: '8px',
      },
      '@media (hover: none)': {
        opacity: '1',
      },
    },
    button: {
      display: 'grid',
      placeItems: 'center',
      minWidth: '40px',
      minHeight: '40px',
      background: 'var(--petrus-colors-shell-reservation-overlay)',
      color: 'var(--petrus-colors-shell-text)',
      border: '1px solid currentColor',
      fontFamily: 'Arial, sans-serif',
      fontSize: '20px',
      '@media (max-width: 640px)': {
        minWidth: '34px',
        minHeight: '40px',
      },
      _hover: {
        background: 'var(--petrus-colors-shell-header)',
        color: 'var(--petrus-colors-shell-hover)',
      },
    },
    icon: {
      width: '20px',
      height: '20px',
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
