// Presentation metadata only. Contentful owns dish content, availability and prices.
export const breakfastCategoryId = '1TGLJkgOcZLTlTf4gV18Nx';
export const eggDishId = '3vyOJS1k01usuZgZKJpPA5';

export const breakfastLayout: Record<
  string,
  {
    section: 'breakfast' | 'sandwiches' | 'sweet';
    featured?: boolean;
    imageFirst?: boolean;
  }
> = {
  qnFbLyPe2SgM2AMUjyxYi: {
    section: 'breakfast',
    featured: true,
    imageFirst: true,
  },
  '6rbVTQxq88LUl6JLzOlUfi': {
    section: 'breakfast',
    featured: true,
    imageFirst: false,
  },
  '1WA0fKC2udaatVrwdGuO0': { section: 'sandwiches' },
  '3SzquS4JMibcEw6hIcExTb': { section: 'sandwiches' },
  gsKm88oQlxfJgHyB9Yfbg: { section: 'sandwiches' },
  '4RMrTFlxStZ4o9nypxscHq': { section: 'sandwiches' },
  '4vWbobKxmHiZbP7ik4A5XG': {
    section: 'sweet',
    featured: true,
    imageFirst: true,
  },
  '22BPOiP4iwjIqHlAlfa67M': {
    section: 'sweet',
    featured: true,
    imageFirst: false,
  },
};
