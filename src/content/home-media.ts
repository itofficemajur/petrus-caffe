const base = '/images/home/';
export const homeMedia = {
  hero: base + 'petrus-slider-homepage-scaled-1.webp',
  emblem: base + 'petrus-emblem.svg',
  pattern: base + 'Petrus-pozadina.jpg',
  marble: base + 'Marble-Seamless-Texture.webp',
  food: ['HRANA-HP-1.webp', 'HRANA-HP-2.webp', 'HRANA-HP-3.webp'].map((name) => base + name),
  bar: ['BAR-HP-1.webp', 'BAR-HP-2.jpg', 'kokteli-3-parallax-img.webp'].map((name) => base + name),
  ambience: ['AMBIJENT-HP-01.webp', 'AMBIJENT-HP-2.webp', 'AMBIJENT-HP-3.webp'].map(
    (name) => base + name,
  ),
} as const;
