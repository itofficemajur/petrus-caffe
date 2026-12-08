import { FaFacebook, FaInstagram } from 'react-icons/fa';
import { SiFacebook, SiInstagram } from 'react-icons/si';

import { Flex, Icon, Link, type SystemStyleObject } from '@/components/ui/chakra';
import { restaurant } from '@/config/site';

type SocialPlatform = keyof typeof restaurant.social;
type SocialVariant = 'footer' | 'contact';

const platforms = {
  instagram: { label: 'Instagram', footerIcon: FaInstagram, contactIcon: SiInstagram },
  facebook: { label: 'Facebook', footerIcon: FaFacebook, contactIcon: SiFacebook },
};

export function SocialLink({
  platform,
  variant = 'footer',
}: {
  platform: SocialPlatform;
  variant?: SocialVariant;
}) {
  const { label, footerIcon, contactIcon } = platforms[platform];
  const PlatformIcon = variant === 'contact' ? contactIcon : footerIcon;

  return (
    <Link
      sx={variant === 'contact' ? style.social.contactLink : style.social.link}
      href={restaurant.social[platform]}
      aria-label={label}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Icon asChild sx={variant === 'contact' ? style.social.contactIcon : style.social.icon}>
        <PlatformIcon />
      </Icon>
    </Link>
  );
}

export function SocialLinks({ variant = 'footer' }: { variant?: SocialVariant }) {
  const order: SocialPlatform[] =
    variant === 'contact' ? ['facebook', 'instagram'] : ['instagram', 'facebook'];

  return (
    <Flex sx={variant === 'contact' ? style.social.contactRoot : style.social.root}>
      {order.map((platform) => (
        <SocialLink key={platform} platform={platform} variant={variant} />
      ))}
    </Flex>
  );
}

const style = {
  social: {
    contactRoot: { justifyContent: 'center', gap: '5px', marginBlock: '20px' },
    contactLink: {
      display: 'grid',
      placeItems: 'center',
      width: '50px',
      height: '50px',
      _hover: { color: 'shell.gold' },
    },
    contactIcon: { width: '24px', height: '24px' },
    root: {
      display: 'flex',
      justifyContent: 'center',
      gap: '5px',
      marginBlock: '0 20px',
    },
    link: {
      display: 'grid',
      placeItems: 'center',
      width: '50px',
      height: '50px',
      _hover: {
        color: 'shell.gold',
      },
    },
    icon: {
      width: '25px',
      height: '25px',
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
