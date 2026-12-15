import { ReservationBanner } from '@/components/sections/reservation-banner';
import { Box, Heading, type SystemStyleObject } from '@/components/ui/chakra';
import gallery from '@/content/gallery.json';
import { getPhotoDescription } from '@/content/photo-metadata';
import type { Locale } from '@/i18n/routing';

import { GalleryGrid } from './gallery-grid';

export function GalleryPageContent({ locale }: { locale: Locale }) {
  return (
    <>
      <Box as="section" sx={style.gallery.section} data-component="gallery-page">
        <Box sx={style.gallery.content}>
          <Heading as="h1" sx={style.gallery.title}>
            {gallery.copy[locale].heading}
          </Heading>
          <GalleryGrid
            photos={gallery.photos.map((photo) => ({
              ...photo,
              alt: getPhotoDescription(photo.src, locale),
            }))}
          />
        </Box>
      </Box>
      <ReservationBanner />
    </>
  );
}

const style = {
  gallery: {
    section: { padding: '5%', bg: 'shell.gallery', minHeight: '30vh' },
    content: { padding: '10px' },
    title: {
      fontFamily: 'heading',
      color: 'shell.footer',
      fontSize: '40px',
      fontWeight: '400',
      textAlign: 'center',
      letterSpacing: '5px',
      lineHeight: '1.2',
      marginBottom: '20px',
      paddingBottom: '4%',
      '@media (max-width: 1024px)': { padding: '3%' },
      '@media (max-width: 640px)': {
        fontSize: '30px',
        padding: '0 0 7%',
        overflowWrap: 'anywhere',
      },
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
