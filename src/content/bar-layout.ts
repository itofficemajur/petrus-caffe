// Presentation only: names, drinks and reference order always come from Contentful.
// Each column contains an independent vertical stack, as in the production reference.
export type BarPresentation = {
  heading: 'wide' | 'category' | 'plain' | 'hidden';
  columns?: boolean;
  uppercaseDrinks?: boolean;
  divider?: 'offer' | 'glass' | 'band';
  rightStartsAt?: string;
};

export const barLayout: Record<string, BarPresentation> = {
  j3j6Ce04T6S8zURj34MEV: { heading: 'category', uppercaseDrinks: true },
  '6kyjj2nhcWWqV2MnaeDZeV': { heading: 'category', uppercaseDrinks: true },
  '4KNOkoshW8ZzeiRDkPKcGt': { heading: 'category', uppercaseDrinks: true },
  '7KEoL9iDqRHyJsfmsKKXHX': { heading: 'category', uppercaseDrinks: true },
  '5bcv3NhiYyqYkhbOy3CzRM': { heading: 'category', uppercaseDrinks: true },
  '6dOE9wVFvH9i6Y1AEhOznk': {
    heading: 'wide',
    columns: true,
    rightStartsAt: '5bcv3NhiYyqYkhbOy3CzRM',
  },
  '4RKrHZAeYhunrVIrW57iWb': { heading: 'wide' },
  '5xaK07ywQUx1fN5yKAnbU8': { divider: 'offer', heading: 'wide' },
  '71a6oOEcNLCF9HlH8jMmn7': {
    divider: 'glass',
    heading: 'wide',
    columns: true,
    rightStartsAt: '6qPnqlwIZgMUm4ozGDAWys',
  },
  '1QBJc8PjrgIFLlF2uywQIT': {
    heading: 'wide',
    columns: true,
    rightStartsAt: '2SJBODJlfe57IHdYOxxaNx',
  },
  '4KkmimBFMxmHCq993GCfu6': {
    heading: 'hidden',
    columns: true,
    rightStartsAt: '3jFlG77FhK5wjR2X2CIVuD',
  },
  '19qjOzbziFl51KS2YarS7q': {
    heading: 'wide',
    columns: true,
    rightStartsAt: '2qFynmhLuJcuOkWF7vqWTl',
  },
  '5ajcOsTfcIpTzH0L4UhCTv': {
    heading: 'wide',
    columns: true,
    rightStartsAt: '3WFZotyIwXVY47kQ2ERjpD',
  },
  '7EUdslVkfFo85v5u9LCyrx': {
    heading: 'wide',
    columns: true,
    rightStartsAt: '4zMJkxchbTNqNGzhKKrp3w',
  },
  '7oVKXaNOEe9XAEH4qFVHUP': {
    heading: 'wide',
    columns: true,
    rightStartsAt: 'l9CVexgYUftp9u8fQwSMy',
  },
  '6jrcwL5WirQR3kZIvgcQkt': { heading: 'category' },
  l9CVexgYUftp9u8fQwSMy: { heading: 'category' },
  '5OsWx7XU8BkO3wI3AypBuh': { heading: 'category' },
  '2BXiml8Y4Cfhsny5MwBLOX': { heading: 'category' },
  '2TpYo83Cv8s558uxxjoqhi': { heading: 'category' },
  FPDQtk9X7pTXqdEkY2ePU: { heading: 'plain' },
  '67VpO9Sg2NfJ6waDOqwnDj': { heading: 'plain' },
  '34CghBp66umT24VMQB2b4m': { heading: 'plain' },
  '5COFhnL6q2wKtoWyk2Kbxz': { heading: 'plain' },
};
