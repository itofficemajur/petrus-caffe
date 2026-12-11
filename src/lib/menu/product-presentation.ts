import type { MenuNode } from './types';

export function getProductPresentation(
  item: MenuNode,
  fallback: 'feature' | 'list' = 'feature',
): 'feature' | 'list' | 'notice' {
  // Text-only promotions such as the weekend special retain their dedicated layout.
  if (item.menuPresentation === 'notice' && !item.image) {
    return 'notice';
  }
  if (item.showImage !== undefined) {
    return item.showImage ? 'feature' : 'list';
  }

  return item.menuPresentation ?? fallback;
}
