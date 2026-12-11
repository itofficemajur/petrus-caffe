'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { LuX, LuZoomIn, LuZoomOut } from 'react-icons/lu';

import {
  Box,
  Button,
  Dialog,
  Flex,
  Icon,
  IconButton,
  Portal,
  type SystemStyleObject,
  VisuallyHidden,
} from '@/components/ui/chakra';
import { warmImage } from '@/lib/media/preload-images';
import type { MenuNode } from '@/lib/menu/types';

export function MenuProductImage({
  image,
  title,
  priority = false,
}: {
  image: NonNullable<MenuNode['image']>;
  title: string;
  priority?: boolean;
}) {
  const t = useTranslations('Menu');
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const warmLightbox = () => {
    void warmImage(
      { src: image.url, width: image.width, height: image.height, sizes: '95vw' },
      'auto',
    );
  };

  return (
    <>
      <Button
        ref={trigger}
        type="button"
        sx={style.photo.trigger}
        aria-label={t('openPhoto', { title })}
        onClick={() => setOpen(true)}
        onPointerEnter={warmLightbox}
        onFocus={warmLightbox}
        data-component="menu-product-image"
        data-slot="menu-image"
      >
        <Box asChild sx={style.photo.image}>
          <Image
            src={image.url}
            alt={title || image.alt}
            width={image.width}
            height={image.height}
            loading="eager"
            fetchPriority={priority ? 'high' : undefined}
            sizes="(max-width: 640px) 90vw, (max-width: 1199px) 43vw, 34vw"
          />
        </Box>
      </Button>
      <Dialog.Root
        open={open}
        onOpenChange={(details) => {
          setOpen(details.open);
          if (!details.open) {
            setZoomed(false);
          }
        }}
        initialFocusEl={() => close.current}
        finalFocusEl={() => trigger.current}
        lazyMount
        unmountOnExit
      >
        <Portal>
          <Dialog.Backdrop sx={style.lightbox.backdrop} />
          <Dialog.Positioner sx={style.lightbox.positioner}>
            <Dialog.Content sx={style.lightbox.content} aria-describedby={undefined}>
              <VisuallyHidden asChild>
                <Dialog.Title>{title}</Dialog.Title>
              </VisuallyHidden>
              <Flex sx={style.lightbox.toolbar}>
                <IconButton
                  type="button"
                  sx={style.lightbox.action}
                  aria-label={t(zoomed ? 'zoomOut' : 'zoomIn')}
                  aria-pressed={zoomed}
                  onClick={() => setZoomed(!zoomed)}
                >
                  <Icon asChild>{zoomed ? <LuZoomOut /> : <LuZoomIn />}</Icon>
                </IconButton>
                <Dialog.CloseTrigger asChild>
                  <IconButton
                    ref={close}
                    type="button"
                    sx={style.lightbox.action}
                    aria-label={t('closePhoto')}
                  >
                    <Icon asChild>
                      <LuX />
                    </Icon>
                  </IconButton>
                </Dialog.CloseTrigger>
              </Flex>
              <Box sx={style.lightbox.viewport} data-zoomed={zoomed}>
                <Box asChild sx={style.lightbox.image}>
                  <Image
                    src={image.url}
                    alt={title || image.alt}
                    width={image.width}
                    height={image.height}
                    loading="eager"
                    sizes="95vw"
                  />
                </Box>
              </Box>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
}

const style = {
  photo: {
    trigger: {
      display: 'block',
      width: '100%',
      height: '300px',
      position: 'relative',
      zIndex: '1',
      padding: '0',
      cursor: 'zoom-in',
      background: 'transparent',
      transition: 'box-shadow 0.3s ease',
      _hover: { boxShadow: '0 0 10px 5px var(--petrus-colors-shell-shadowStrong)' },
      '@media (max-width: 640px)': { height: '240px' },
    },
    image: { width: '100%', height: '100%', objectFit: 'cover' },
  },
  lightbox: {
    backdrop: { position: 'fixed', inset: '0', background: 'shell.lightbox', zIndex: '1400' },
    positioner: {
      position: 'fixed',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      zIndex: '1401',
      '@media (max-width: 640px)': { padding: '8px' },
    },
    content: {
      width: 'fit-content',
      maxWidth: '95vw',
      maxHeight: '95dvh',
      background: 'shell.header',
      color: 'shell.text',
      borderRadius: '0',
      overflow: 'hidden',
      boxShadow: '0 0 20px var(--petrus-colors-shell-shadowStrong)',
    },
    toolbar: { justifyContent: 'flex-end', alignItems: 'center', padding: '4px 8px' },
    action: {
      position: 'static',
      flexShrink: '0',
      width: '44px',
      height: '44px',
      fontSize: '24px',
      display: 'inline-flex',
      justifyContent: 'center',
      alignItems: 'center',
      _hover: { color: 'shell.gold' },
    },
    viewport: {
      overflow: 'auto',
      maxHeight: 'calc(95dvh - 52px)',
      '&[data-zoomed="true"] img': {
        maxWidth: 'none',
        maxHeight: 'none',
        width: 'max(140vw, 1200px)',
        height: 'auto',
      },
    },
    image: {
      display: 'block',
      width: 'auto',
      height: 'auto',
      maxWidth: '95vw',
      maxHeight: 'calc(95dvh - 52px)',
      objectFit: 'contain',
      margin: 'auto',
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
