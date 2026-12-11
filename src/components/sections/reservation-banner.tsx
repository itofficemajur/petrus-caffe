import Image from 'next/image';
import { getTranslations } from 'next-intl/server';

import { NavigationLink } from '@/components/shared/navigation-link';
import { Box, Grid, Link, type SystemStyleObject } from '@/components/ui/chakra';

type ReservationBannerProps = { imageSrc?: string; showAction?: boolean };
export async function ReservationBanner({
  imageSrc = '/images/home/Rezervacije-bcg.webp',
  showAction = true,
}: ReservationBannerProps = {}) {
  const t = await getTranslations('Shell');

  return (
    <Grid
      as="section"
      sx={style.reservation.banner}
      aria-label={t('reservations')}
      data-component="reservation-banner"
    >
      <Box sx={style.reservation.media} aria-hidden="true" data-slot="media">
        <Box asChild sx={style.reservation.image}>
          <Image src={imageSrc} alt="" fill loading="eager" sizes="100vw" />
        </Box>
      </Box>
      {showAction && (
        <Link asChild unstyled={false} variant="reservation" sx={style.reservation.button}>
          <NavigationLink href="/reservations">{t('reservations')}</NavigationLink>
        </Link>
      )}
    </Grid>
  );
}

const style = {
  reservation: {
    banner: {
      '--reservation-height': '600px',
      position: 'relative',
      display: 'grid',
      placeItems: 'center',
      minHeight: 'var(--reservation-height)',
      overflow: 'hidden',
      fontFamily: 'var(--petrus-fonts-heading)',
      boxShadow: '0 0 10px 3px var(--petrus-colors-shell-shadow)',
      '@supports (animation-timeline: view())': {
        '@media (min-width: 1025px) and (prefers-reduced-motion: no-preference)': {
          viewTimelineName: '--reservation-parallax',
          viewTimelineAxis: 'block',
          viewTimelineInset: '0',
        },
      },
    },
    media: {
      position: 'absolute',
      inset: '0',
      '@supports (animation-timeline: view())': {
        '@media (min-width: 1025px) and (prefers-reduced-motion: no-preference)': {
          // A viewport-height photo stays visually pinned while the section clips it.
          inset: '0 0 auto',
          height: 'max(100vh, var(--reservation-height))',
          animation: 'petrusReservationParallax linear both',
          animationTimeline: '--reservation-parallax',
          animationRange: 'entry 0% exit 100%',
        },
      },
    },
    image: {
      objectFit: 'cover',
      '@media (max-width: 640px)': {
        objectPosition: 'left center',
      },
    },
    button: { position: 'relative', zIndex: '1' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
