'use client';

import { Suspense, use, useContext, useEffect } from 'react';

import { BarContext } from '@/components/bar/bar-provider';
import { useMenu } from '@/components/menu/menu-provider';
import { barFeatureMedia } from '@/content/bar-media';
import { breakfastCategoryId } from '@/content/breakfast-layout';
import gallery from '@/content/gallery.json';
import { homeMedia } from '@/content/home-media';
import type { BarNode, BarResult } from '@/lib/bar/types';
import {
  enqueueWarmImages,
  type PreloadImageTarget,
  scheduleAfterLoad,
} from '@/lib/media/preload-images';
import type { MenuNode, MenuResult } from '@/lib/menu/types';

const STATIC_HERO_TARGETS: readonly PreloadImageTarget[] = [
  { src: homeMedia.hero, fill: true, sizes: '100vw' },
  { src: homeMedia.emblem, width: 400, height: 400, unoptimized: true },
  { src: '/images/contact/BAR-HP-1.webp', fill: true, sizes: '100vw' },
  { src: '/images/home/Rezervacije-bcg.webp', fill: true, sizes: '100vw' },
];

const STATIC_FEATURE_LEAD_TARGETS: readonly PreloadImageTarget[] = [
  { src: homeMedia.food[0], fill: true, sizes: '(max-width: 640px) 100vw, 50vw' },
  { src: homeMedia.bar[0], fill: true, sizes: '(max-width: 640px) 100vw, 50vw' },
  { src: homeMedia.ambience[0], fill: true, sizes: '(max-width: 640px) 100vw, 50vw' },
  ...Object.values(barFeatureMedia)
    .filter((images): images is readonly [string, ...string[]] => Boolean(images?.length))
    .map((images) => ({
      src: images[0],
      fill: true as const,
      sizes: '(max-width: 640px) 100vw, 50vw',
    })),
];

const STATIC_FEATURE_REST_TARGETS: readonly PreloadImageTarget[] = [
  ...homeMedia.food.slice(1),
  ...homeMedia.bar.slice(1),
  ...homeMedia.ambience.slice(1),
  ...Object.values(barFeatureMedia).flatMap((images) => (images ? images.slice(1) : [])),
].map((src) => ({
  src,
  fill: true,
  sizes: '(max-width: 640px) 100vw, 50vw',
}));

const GALLERY_TARGETS: readonly PreloadImageTarget[] = gallery.photos.map((photo) => ({
  src: photo.src,
  fill: true,
  sizes: '(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw',
}));

const STATIC_DECORATIVE_TARGETS: readonly PreloadImageTarget[] = [
  { src: homeMedia.pattern, width: 400, height: 400, unoptimized: true },
  { src: homeMedia.marble, width: 400, height: 400, unoptimized: true },
  { src: '/images/contact/Petrus-pozadina.jpg', width: 400, height: 400, unoptimized: true },
  { src: '/images/contact/Petrus-pozadina-2.jpg', width: 400, height: 400, unoptimized: true },
  { src: '/images/reservations/Petrus-pozadina.jpg', width: 400, height: 400, unoptimized: true },
  { src: '/images/home/petrus-ornament.svg', width: 50, height: 50, unoptimized: true },
  { src: '/images/menu/sidebar-ornament.svg', width: 18, height: 18, unoptimized: true },
  { src: '/images/breakfast/breakfast-ornament.svg', width: 20, height: 25, unoptimized: true },
];

const MENU_IMAGE_SIZES = '(max-width: 640px) 90vw, (max-width: 1199px) 43vw, 34vw';
const BAR_GROUP_IMAGE_SIZES = '(max-width: 767px) 100vw, 1200px';
const BAR_DRINK_IMAGE_SIZES = '(max-width: 767px) 90vw, 500px';

function collectMenuTargets(
  nodes: readonly MenuNode[],
  targets: PreloadImageTarget[],
  seen: Set<string>,
) {
  for (const node of nodes) {
    if (node.image && node.showImage !== false && !seen.has(node.image.url)) {
      seen.add(node.image.url);
      targets.push({
        src: node.image.url,
        width: node.image.width,
        height: node.image.height,
        sizes: MENU_IMAGE_SIZES,
      });
    }
    if (node.items.length > 0) {
      collectMenuTargets(node.items, targets, seen);
    }
  }
}

function findMenuNodeById(nodes: readonly MenuNode[], id: string): MenuNode | undefined {
  for (const node of nodes) {
    if (node.id === id) {
      return node;
    }
    const match = findMenuNodeById(node.items, id);
    if (match) {
      return match;
    }
  }

  return undefined;
}

function collectBarNodeTargets(nodes: readonly BarNode[], targets: PreloadImageTarget[]) {
  for (const node of nodes) {
    if (node.image) {
      targets.push({
        src: node.image.url,
        width: node.image.width,
        height: node.image.height,
        sizes: node.kind === 'group' ? BAR_GROUP_IMAGE_SIZES : BAR_DRINK_IMAGE_SIZES,
      });
    }
    if (node.items.length > 0) {
      collectBarNodeTargets(node.items, targets);
    }
  }
}

function buildCatalogTargets(menu: MenuResult, bar: BarResult): PreloadImageTarget[] {
  const targets: PreloadImageTarget[] = [];

  if (bar.status === 'ready' && bar.data.heroImage) {
    targets.push({ src: bar.data.heroImage.url, fill: true, sizes: '100vw' });
  }

  if (menu.status === 'ready') {
    const seenMenuImages = new Set<string>();
    const breakfastNode = findMenuNodeById(menu.groups, breakfastCategoryId);
    if (breakfastNode) {
      collectMenuTargets([breakfastNode], targets, seenMenuImages);
    }
    collectMenuTargets(menu.groups, targets, seenMenuImages);
  }

  if (bar.status === 'ready') {
    collectBarNodeTargets(bar.data.groups, targets);
  }

  return targets;
}

function StaticMediaPreloader() {
  useEffect(() => {
    return scheduleAfterLoad(() => {
      enqueueWarmImages([
        ...STATIC_HERO_TARGETS,
        ...STATIC_FEATURE_LEAD_TARGETS,
        ...STATIC_FEATURE_REST_TARGETS,
        ...GALLERY_TARGETS,
        ...STATIC_DECORATIVE_TARGETS,
      ]);
    });
  }, []);

  return null;
}

function CatalogMediaPreloader() {
  const menu = useMenu();
  const bar = use(useContext(BarContext));

  useEffect(() => {
    const targets = buildCatalogTargets(menu, bar);
    if (targets.length === 0) {
      return;
    }

    return scheduleAfterLoad(() => {
      enqueueWarmImages(targets);
    });
  }, [menu, bar]);

  return null;
}

export function CatalogImagePreloader() {
  return (
    <>
      <StaticMediaPreloader />
      <Suspense fallback={null}>
        <CatalogMediaPreloader />
      </Suspense>
    </>
  );
}
