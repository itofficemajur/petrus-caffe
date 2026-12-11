// Presentation only. Product names, descriptions, images and prices come from Contentful.
export const menuCategoryLayout: Record<
  string,
  { variant: 'feature' | 'list'; inlineCategories?: boolean }
> = {
  mxGI3xdrjoiElRJspGeWs: { variant: 'feature', inlineCategories: true },
  '4Rlk1r8OYRUds1JnhVObxN': { variant: 'feature' },
  '2EPh8jo5qpUFY9CfS0l4Lr': { variant: 'feature' },
  '3uoCEabQ55Fo0LoUGfCrF8': { variant: 'list' },
  '3Y8m5GyWHAcyfkgm7xFGvx': { variant: 'list' },
  '2XRujpFngIa2VdTwXcQ3jm': { variant: 'list' },
};

// The source pancake group mixes four photo cards with a simple list of fillings.
export const menuListProductIds = new Set([
  '6Pet3g6hcdJWHAO8Zbh9ge',
  '5xBVu6thfyB4Ci2q6wr3R2',
  '675uVt3efbtpvVp3CRziIj',
  '4YwfIEzLqepNnPlPaXtyEv',
  '2uPIZsodUkJHUS47XvtTvQ',
  '3tRAZ2F3s6wM9J750QTLkU',
  '1vmdYwvyyJs6i7oa5YLxTB',
  '3hoW6ICaORFV7pHmskdSLL',
  '4guSKkxP9R4xqTxXKFZFN1',
]);
