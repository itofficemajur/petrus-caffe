'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { LuMaximize, LuShare2, LuX, LuZoomIn, LuZoomOut } from 'react-icons/lu';

import { ContentfulImage as Image } from '@/components/shared/contentful-image';
import {
  Box,
  Button,
  Flex,
  Icon,
  IconButton,
  Portal,
  type SystemStyleObject,
  Text,
  VisuallyHidden,
} from '@/components/ui/chakra';
import { Dialog } from '@/components/ui/chakra-dialog';
import type { Locale } from '@/i18n/routing';
import { warmImage } from '@/lib/media/preload-images';
import type { MenuNode } from '@/lib/menu/types';

export function MenuProductImage({
  image,
  title,
  priority = false,
  fullWidth = false,
}: {
  image: NonNullable<MenuNode['image']>;
  title: string;
  priority?: boolean;
  fullWidth?: boolean;
}) {
  const t = useTranslations('Menu');
  const locale = useLocale() as Locale;
  const alt = image.alts?.[locale]?.trim() || title;
  const gallery = useTranslations('Gallery');
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const warmLightbox = () => {
    void warmImage(
      { src: image.url, width: image.width, height: image.height, sizes: '95vw' },
      'auto',
    );
  };

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === content.current) {
        await document.exitFullscreen();
      } else if (document.fullscreenEnabled && content.current && !document.fullscreenElement) {
        await content.current.requestFullscreen();
      } else {
        setNotice(gallery('fullscreenUnavailable'));
      }
    } catch {
      setNotice(gallery('fullscreenUnavailable'));
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(image.url);
      setNotice(gallery('copied'));
    } catch {
      setNotice(gallery('copyUnavailable'));
    }
  }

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
        data-full-width={fullWidth}
        data-component="menu-product-image"
        data-slot="menu-image"
      >
        <Box asChild sx={style.photo.image}>
          <Image
            src={image.url}
            alt={alt}
            width={image.width}
            height={image.height}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            sizes={
              fullWidth
                ? '(max-width: 1199px) 95vw, (max-width: 1440px) 65vw, 950px'
                : '(max-width: 640px) 90vw, (max-width: 1199px) 43vw, 34vw'
            }
          />
        </Box>
      </Button>
      <Dialog.Root
        open={open}
        onOpenChange={(details) => {
          setOpen(details.open);
          if (!details.open) {
            if (document.fullscreenElement === content.current) {
              void document.exitFullscreen().catch(() => {
                console.error('Unable to exit photo fullscreen');
              });
            }
            setZoomed(false);
            setSharing(false);
            setNotice('');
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
            <Dialog.Content ref={content} sx={style.lightbox.content} aria-describedby={undefined}>
              <VisuallyHidden asChild>
                <Dialog.Title>{title}</Dialog.Title>
              </VisuallyHidden>
              <Flex sx={style.lightbox.toolbar}>
                <IconButton
                  type="button"
                  sx={style.lightbox.action}
                  aria-label={gallery('fullscreen')}
                  onClick={toggleFullscreen}
                >
                  <Icon asChild>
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
                  <Icon asChild>{zoomed ? <LuZoomOut /> : <LuZoomIn />}</Icon>
                </IconButton>
                <IconButton
                  type="button"
                  sx={style.lightbox.action}
                  aria-label={gallery('share')}
                  aria-expanded={sharing}
                  onClick={() => setSharing(!sharing)}
                >
                  <Icon asChild>
                    <LuShare2 />
                  </Icon>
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
              {sharing && (
                <Flex sx={style.lightbox.sharePanel}>
                  <Button type="button" sx={style.lightbox.shareAction} onClick={copyLink}>
                    {gallery('copyLink')}
                  </Button>
                </Flex>
              )}
              <Box sx={style.lightbox.viewport} data-zoomed={zoomed}>
                <Box asChild sx={style.lightbox.image}>
                  <Image
                    src={image.url}
                    alt={alt}
                    width={image.width}
                    height={image.height}
                    loading="eager"
                    sizes="95vw"
                  />
                </Box>
              </Box>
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
  photo: {
    trigger: {
      display: 'block',
      width: '100%',
      height: '300px',
      position: 'relative',
      zIndex: '1',
      padding: '0',
      cursor: 'pointer',
      background: 'transparent',
      transition: 'box-shadow 0.3s ease',
      _hover: { boxShadow: '0 4px 16px 2px {colors.shell.shadowStrong}' },
      '@media (max-width: 640px)': { height: '240px' },
      '&[data-full-width="true"]': {
        height: 'auto',
        boxShadow: '0 0 10px 3px {colors.shell.shadowStrong}',
        '& img': { height: 'auto', objectFit: 'contain' },
      },
    },
    image: { width: '100%', height: '100%', objectFit: 'cover' },
  },
  lightbox: {
    backdrop: { position: 'fixed', inset: '0', background: 'shell.lightbox', zIndex: '1400' },
    positioner: { position: 'fixed', inset: '0', padding: '0', zIndex: '1401' },
    content: {
      position: 'relative',
      width: '100vw',
      maxWidth: 'none',
      height: '100dvh',
      minHeight: '0',
      margin: '0',
      padding: '0',
      background: 'transparent',
      color: 'shell.text',
      borderRadius: '0',
      overflow: 'hidden',
      boxShadow: 'none',
      _fullscreen: { background: 'shell.header' },
    },
    toolbar: {
      position: 'absolute',
      inset: '0 8px auto auto',
      height: '60px',
      justifyContent: 'flex-end',
      alignItems: 'center',
      zIndex: '2',
    },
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
    sharePanel: {
      position: 'absolute',
      top: '56px',
      right: '50px',
      padding: '20px',
      background: 'shell.header',
      border: '1px solid {colors.shell.gold}',
      zIndex: '3',
    },
    shareAction: {
      background: 'transparent',
      color: 'shell.text',
      fontSize: '14px',
      cursor: 'pointer',
      _hover: { color: 'shell.gold' },
    },
    viewport: {
      display: 'grid',
      placeItems: 'center',
      width: '100%',
      height: '100%',
      overflow: 'auto',
      padding: '60px 16px',
      '&[data-zoomed="true"] img': {
        maxWidth: 'none',
        maxHeight: 'none',
        width: 'max(140vw, 1200px)',
        height: 'auto',
      },
      '&[data-zoomed="true"]': { display: 'block' },
    },
    image: {
      display: 'block',
      width: 'auto',
      height: 'auto',
      maxWidth: '100%',
      maxHeight: 'calc(100dvh - 120px)',
      objectFit: 'contain',
      margin: 'auto',
    },
    notice: { position: 'absolute', bottom: '12px', left: '20px', fontSize: '14px', zIndex: '2' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
