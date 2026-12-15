import { barFeatureMedia } from '@/content/bar-media';
import gallery from '@/content/gallery.json';
import { homeMedia } from '@/content/home-media';
import type { PagePath } from '@/i18n/pathnames';
import type { BarNode, BarResult } from '@/lib/bar/types';

export function getPageImages(path: PagePath, bar: BarResult): string[] {
  switch (path) {
    case '/':
      return [homeMedia.hero, ...homeMedia.food, ...homeMedia.bar, ...homeMedia.ambience];
    case '/gallery':
      return gallery.photos.map((photo) => photo.src);
    case '/contact':
      return ['/images/contact/BAR-HP-1.webp'];
    case '/bar': {
      const images = new Set<string>();
      function visit(nodes: BarNode[]) {
        for (const node of nodes) {
          if (node.image) {
            images.add(node.image.url);
          }
          visit(node.items);
        }
      }
      if (bar.status === 'ready') {
        for (const group of bar.data.groups) {
          for (const src of barFeatureMedia[group.id] ?? []) {
            images.add(src);
          }
        }
        if (bar.data.heroImage) {
          images.add(bar.data.heroImage.url);
        }
        visit(bar.data.groups);
      }

      return [...images];
    }
    default:
      return [];
  }
}
