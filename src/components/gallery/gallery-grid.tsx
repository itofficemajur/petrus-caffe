'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import {
  LuChevronLeft,
  LuChevronRight,
  LuMaximize,
  LuShare2,
  LuX,
  LuZoomIn,
  LuZoomOut,
} from 'react-icons/lu';

import {
  Box,
  Button,
  Dialog,
  Flex,
  Grid,
  Icon,
  IconButton,
  Link,
  Portal,
  type SystemStyleObject,
  Text,
  VisuallyHidden,
} from '@/components/ui/chakra';

type GalleryPhoto = { src: string; width: number; height: number; title: string };

export function GalleryGrid({ photos }: { photos: GalleryPhoto[] }) {
  const t = useTranslations('Gallery');
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [loadedPhotos, setLoadedPhotos] = useState(
    () => new Set(photos.slice(0, 9).map((photo) => photo.src)),
  );

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) {
      return;
    }
    if (!('IntersectionObserver' in window)) {
      const frame = requestAnimationFrame(() => {
        setLoadedPhotos(new Set(photos.map((photo) => photo.src)));
      });

      return () => cancelAnimationFrame(frame);
    }
    grid.dataset.motionReady = 'true';
    const observer = new IntersectionObserver(
      (entries) => {
        const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        const incoming = new Set<string>();
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }
          const index = Number((entry.target as HTMLElement).dataset.photoIndex);
          const rowStart = Math.floor(index / columns) * columns;
          for (
            let offset = rowStart;
            offset < Math.min(rowStart + columns, photos.length);
            offset++
          ) {
            incoming.add(photos[offset].src);
          }
          (entry.target as HTMLElement).dataset.visible = 'true';
          observer.unobserve(entry.target);
        }
        if (incoming.size) {
          setLoadedPhotos((current) => new Set([...current, ...incoming]));
        }
      },
      { threshold: 0.05 },
    );
    for (const thumbnail of grid.children) {
      observer.observe(thumbnail);
    }

    return () => observer.disconnect();
  }, [photos]);
  const [active, setActive] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState('');
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const photo = active === null ? null : photos[active];

  function close() {
    if (document.fullscreenElement === contentRef.current) {
      void document.exitFullscreen().catch(() => undefined);
    }
    setActive(null);
    setZoomed(false);
    setSharing(false);
    setNotice('');
  }

  function move(direction: number) {
    setActive((current) =>
      current === null ? null : (current + direction + photos.length) % photos.length,
    );
    setZoomed(false);
    setSharing(false);
    setNotice('');
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.fullscreenEnabled && contentRef.current) {
        await contentRef.current.requestFullscreen();
      } else {
        setNotice(t('fullscreenUnavailable'));
      }
    } catch {
      setNotice(t('fullscreenUnavailable'));
    }
  }

  async function copyLink() {
    if (!photo) {
      return;
    }
    try {
      await navigator.clipboard.writeText(new URL(photo.src, window.location.origin).href);
      setNotice(t('copied'));
    } catch {
      setNotice(t('copyUnavailable'));
    }
  }

  return (
    <>
      <Grid ref={gridRef} sx={style.gallery.grid} data-component="gallery-grid">
        {photos.map((item, index) => (
          <Button
            key={item.src}
            type="button"
            sx={style.gallery.thumbnail}
            data-photo-index={index}
            onFocus={() => {
              setLoadedPhotos((current) => new Set([...current, item.src]));
            }}
            aria-label={t('openPhoto', { number: index + 1 })}
            onClick={(event) => {
              triggerRef.current = event.currentTarget;
              setActive(index);
            }}
          >
            {loadedPhotos.has(item.src) && (
              <Box asChild sx={style.gallery.image}>
                <Image
                  src={item.src}
                  alt={t('photoAlt', { number: index + 1 })}
                  fill
                  loading="eager"
                  onLoad={(event) => {
                    event.currentTarget.parentElement?.setAttribute('data-loaded', 'true');
                  }}
                  sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
                />
              </Box>
            )}
          </Button>
        ))}
      </Grid>
      <Dialog.Root
        open={active !== null}
        onOpenChange={(details) => {
          if (!details.open) {
            close();
          }
        }}
        initialFocusEl={() => closeRef.current}
        finalFocusEl={() => triggerRef.current}
        lazyMount
        unmountOnExit
      >
        <Portal>
          <Dialog.Backdrop sx={style.lightbox.backdrop} />
          <Dialog.Positioner sx={style.lightbox.positioner}>
            <Dialog.Content
              ref={contentRef}
              sx={style.lightbox.content}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight') {
                  event.preventDefault();
                  move(1);
                }
                if (event.key === 'ArrowLeft') {
                  event.preventDefault();
                  move(-1);
                }
              }}
              onTouchStart={(event) => {
                const touch = event.touches[0];
                touchStart.current = { x: touch.clientX, y: touch.clientY };
              }}
              onTouchEnd={(event) => {
                const start = touchStart.current;
                const touch = event.changedTouches[0];
                if (
                  start &&
                  !zoomed &&
                  Math.abs(touch.clientX - start.x) > 50 &&
                  Math.abs(touch.clientX - start.x) > Math.abs(touch.clientY - start.y)
                ) {
                  move(touch.clientX < start.x ? 1 : -1);
                }
                touchStart.current = null;
              }}
            >
              <VisuallyHidden asChild>
                <Dialog.Title>{t('title')}</Dialog.Title>
              </VisuallyHidden>
              <Flex sx={style.lightbox.toolbar}>
                <Text sx={style.lightbox.counter} aria-live="polite">
                  {active === null ? '' : `${active + 1} / ${photos.length}`}
                </Text>
                <Flex sx={style.lightbox.actions}>
                  <IconButton
                    type="button"
                    sx={style.lightbox.action}
                    aria-label={t('fullscreen')}
                    onClick={toggleFullscreen}
                  >
                    <Icon asChild sx={style.lightbox.icon}>
                      <LuMaximize />
                    </Icon>
                  </IconButton>
                  <IconButton
                    type="button"
                    sx={style.lightbox.action}
                    aria-label={t(zoomed ? 'zoomOut' : 'zoomIn')}
                    aria-pressed={zoomed}
                    onClick={() => setZoomed(!zoomed)}
                  >
                    <Icon asChild sx={style.lightbox.icon}>
                      {zoomed ? <LuZoomOut /> : <LuZoomIn />}
                    </Icon>
                  </IconButton>
                  <IconButton
                    type="button"
                    sx={style.lightbox.action}
                    aria-label={t('share')}
                    aria-expanded={sharing}
                    onClick={() => setSharing(!sharing)}
                  >
                    <Icon asChild sx={style.lightbox.icon}>
                      <LuShare2 />
                    </Icon>
                  </IconButton>
                  <Dialog.CloseTrigger asChild>
                    <IconButton
                      ref={closeRef}
                      type="button"
                      sx={style.lightbox.action}
                      aria-label={t('close')}
                    >
                      <Icon asChild sx={style.lightbox.icon}>
                        <LuX />
                      </Icon>
                    </IconButton>
                  </Dialog.CloseTrigger>
                </Flex>
              </Flex>
              {sharing && photo && (
                <Flex sx={style.lightbox.sharePanel}>
                  <Button type="button" sx={style.lightbox.shareAction} onClick={copyLink}>
                    {t('copyLink')}
                  </Button>
                  <Link sx={style.lightbox.shareAction} href={photo.src} download>
                    {t('download')}
                  </Link>
                </Flex>
              )}
              {photo && (
                <Box
                  sx={zoomed ? style.lightbox.zoomCanvas : style.lightbox.canvas}
                  onClick={(event) => {
                    if (event.target === event.currentTarget) {
                      close();
                    }
                  }}
                >
                  <Box sx={zoomed ? style.lightbox.zoomMedia : style.lightbox.media}>
                    <Box asChild sx={style.lightbox.image}>
                      <Image
                        src={photo.src}
                        alt={t('photoAlt', { number: (active ?? 0) + 1 })}
                        fill
                        sizes="100vw"
                        unoptimized
                        draggable={false}
                        onDoubleClick={() => setZoomed(!zoomed)}
                      />
                    </Box>
                  </Box>
                </Box>
              )}
              <IconButton
                type="button"
                sx={style.lightbox.previous}
                aria-label={t('previous')}
                onClick={() => move(-1)}
              >
                <Icon asChild sx={style.lightbox.arrow}>
                  <LuChevronLeft />
                </Icon>
              </IconButton>
              <IconButton
                type="button"
                sx={style.lightbox.next}
                aria-label={t('next')}
                onClick={() => move(1)}
              >
                <Icon asChild sx={style.lightbox.arrow}>
                  <LuChevronRight />
                </Icon>
              </IconButton>
              <Text sx={style.lightbox.notice} role="status">
                {notice}
              </Text>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
}

const style = {
  gallery: {
    grid: {
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gap: '10px',
      '&[data-motion-ready="true"] > button': {
        transition: 'opacity 0.6s ease, transform 0.6s ease',
        transformOrigin: 'center',
      },
      '&[data-motion-ready="true"] > button:not(:focus-visible):not([data-visible="true"][data-loaded="true"])':
        {
          opacity: '0',
          transform: 'scale(0.96)',
        },
      '@media (prefers-reduced-motion: reduce)': {
        '&[data-motion-ready="true"] > button': {
          opacity: '1 !important',
          transform: 'none !important',
          transition: 'none',
        },
      },
      '@media (max-width: 1024px)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
      '@media (max-width: 640px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
    },
    thumbnail: {
      display: 'block',
      position: 'relative',
      width: '100%',
      aspectRatio: '3 / 2',
      padding: '0',
      border: '0',
      borderRadius: '0',
      overflow: 'hidden',
      cursor: 'pointer',
      _after: {
        content: '""',
        position: 'absolute',
        inset: '0',
        background: 'transparent',
        transition: 'background-color 0.5s ease',
      },
      _hover: { _after: { background: 'shell.galleryHover' } },
      _focusVisible: { _after: { background: 'shell.galleryHover' } },
    },
    image: { objectFit: 'cover', objectPosition: 'center' },
  },
  lightbox: {
    backdrop: { position: 'fixed', inset: '0', bg: 'shell.lightbox', zIndex: '1500' },
    positioner: { position: 'fixed', inset: '0', zIndex: '1500', padding: '0' },
    content: {
      position: 'relative',
      width: '100vw',
      maxWidth: 'none',
      height: '100dvh',
      minHeight: '0',
      margin: '0',
      padding: '0',
      borderRadius: '0',
      bg: 'transparent',
      color: 'shell.text',
      boxShadow: 'none',
      overflow: 'hidden',
      fontFamily: 'body',
      _fullscreen: { bg: 'shell.header' },
    },
    toolbar: {
      position: 'absolute',
      inset: '0 0 auto',
      height: '60px',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingInline: '20px 8px',
      zIndex: '2',
    },
    counter: { fontSize: '14px', lineHeight: '1' },
    actions: { gap: '0' },
    action: {
      position: 'relative',
      inset: 'auto',
      display: 'grid',
      placeItems: 'center',
      width: '44px',
      height: '44px',
      bg: 'transparent',
      color: 'shell.text',
      border: '0',
      cursor: 'pointer',
      _hover: { color: 'shell.hover' },
    },
    icon: { width: '22px', height: '22px' },
    canvas: {
      display: 'grid',
      placeItems: 'center',
      width: '100%',
      height: '100%',
      overflow: 'auto',
    },
    zoomCanvas: { width: '100%', height: '100%', overflow: 'auto' },
    media: { position: 'relative', width: '90vw', height: '86dvh' },
    zoomMedia: { position: 'relative', width: '180vw', height: '172dvh' },
    image: { objectFit: 'contain', cursor: 'zoom-in' },
    previous: {
      position: 'absolute',
      top: '50%',
      left: '6.25vw',
      transform: 'translateY(-50%)',
      width: '44px',
      height: '44px',
      display: 'grid',
      placeItems: 'center',
      bg: 'transparent',
      color: 'shell.text',
      border: '0',
      _hover: { color: 'shell.hover' },
      '@media (max-width: 640px)': { left: '0' },
    },
    next: {
      position: 'absolute',
      top: '50%',
      right: '6.25vw',
      transform: 'translateY(-50%)',
      width: '44px',
      height: '44px',
      display: 'grid',
      placeItems: 'center',
      bg: 'transparent',
      color: 'shell.text',
      border: '0',
      _hover: { color: 'shell.hover' },
      '@media (max-width: 640px)': { right: '0' },
    },
    arrow: { width: '32px', height: '32px' },
    sharePanel: {
      position: 'absolute',
      top: '56px',
      right: '50px',
      flexDirection: 'column',
      gap: '12px',
      padding: '20px',
      bg: 'shell.header',
      zIndex: '3',
      border: '1px solid {colors.shell.gold}',
    },
    shareAction: {
      bg: 'transparent',
      color: 'shell.text',
      fontSize: '14px',
      cursor: 'pointer',
      _hover: { color: 'shell.hover' },
    },
    notice: { position: 'absolute', bottom: '12px', left: '20px', fontSize: '14px', zIndex: '2' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
