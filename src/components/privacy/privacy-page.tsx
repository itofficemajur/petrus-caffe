import { getTranslations } from 'next-intl/server';

import { Ornament } from '@/components/layout/brand';
import {
  Box,
  Flex,
  Grid,
  Heading,
  Link,
  ListItem,
  ListRoot,
  type SystemStyleObject,
  Text,
} from '@/components/ui/chakra';
import { restaurant } from '@/config/site';
import content from '@/content/privacy.json';
import type { Locale } from '@/i18n/routing';

type InlineSpan = { text: string; href?: string };
type PolicyBlock = { type: string; text: string; spans: InlineSpan[]; items: InlineSpan[][] };
type PolicySection = { id: string; title: string; blocks: PolicyBlock[] };

function policySections(blocks: PolicyBlock[]) {
  const sections: PolicySection[] = [];
  for (const block of blocks) {
    if (block.type === 'heading') {
      sections.push({
        id: `privacy-section-${sections.length + 1}`,
        title: block.text,
        blocks: [],
      });
    } else {
      sections.at(-1)?.blocks.push(block);
    }
  }

  return sections;
}

function InlineContent({ spans }: { spans: InlineSpan[] }) {
  return spans.map((span, index) => {
    if (span.href && /^(https?:\/\/|mailto:|tel:)/i.test(span.href)) {
      return (
        <Link key={index} href={span.href} sx={style.article.link}>
          {span.text}
        </Link>
      );
    }

    return span.text;
  });
}

export async function PrivacyPage({ locale }: { locale: Locale }) {
  const copy = content[locale];
  const t = await getTranslations('Privacy');
  const sections = policySections(copy.blocks.slice(2));

  return (
    <Box data-component="privacy-page" sx={style.page.root}>
      <Box as="header" sx={style.hero.root}>
        <Box sx={style.hero.content}>
          <Text sx={style.hero.eyebrow}>PETRUS CAFFE GALLERY BAR</Text>
          <Heading as="h1" sx={style.hero.title}>
            {copy.blocks[0].text}
          </Heading>
          <Ornament />
          <Text sx={style.hero.intro}>
            <InlineContent spans={copy.blocks[1].spans} />
          </Text>
        </Box>
      </Box>
      <Grid sx={style.page.grid}>
        <Box as="aside" sx={style.contents.root}>
          <Box as="nav" sx={style.contents.navigation} aria-label={t('contents')}>
            <Text sx={style.contents.title}>{t('contents')}</Text>
            <Flex sx={style.contents.links}>
              {sections.map((section, index) => (
                <Link key={section.id} href={`#${section.id}`} sx={style.contents.link}>
                  <Text as="span" aria-hidden="true" sx={style.contents.number}>
                    {String(index + 1).padStart(2, '0')}
                  </Text>
                  <Text as="span">{section.title}</Text>
                </Link>
              ))}
            </Flex>
          </Box>
        </Box>
        <Box as="article" sx={style.article.root} aria-label={copy.blocks[0].text}>
          {sections.map((section, index) => (
            <Box
              as="section"
              key={section.id}
              id={section.id}
              sx={style.article.section}
              aria-labelledby={`${section.id}-title`}
            >
              <Flex sx={style.article.heading}>
                <Text as="span" aria-hidden="true" sx={style.article.number}>
                  {String(index + 1).padStart(2, '0')}
                </Text>
                <Heading as="h2" id={`${section.id}-title`} sx={style.article.title}>
                  {section.title}
                </Heading>
              </Flex>
              {section.blocks.map((block, blockIndex) =>
                block.type === 'list' ? (
                  <ListRoot key={blockIndex} sx={style.article.list}>
                    {block.items.map((spans, itemIndex) => (
                      <ListItem key={itemIndex} sx={style.article.item}>
                        <InlineContent spans={spans} />
                      </ListItem>
                    ))}
                  </ListRoot>
                ) : (
                  <Text key={blockIndex} sx={style.article.paragraph}>
                    <InlineContent spans={block.spans} />
                  </Text>
                ),
              )}
            </Box>
          ))}
          <Box sx={style.contact.root}>
            <Heading as="h2" sx={style.contact.title}>
              {t('questions')}
            </Heading>
            <Flex sx={style.contact.links}>
              <Link href={`mailto:${restaurant.email}`} sx={style.contact.link}>
                {restaurant.email}
              </Link>
              <Link href={restaurant.phoneHref} sx={style.contact.link}>
                {restaurant.phone}
              </Link>
            </Flex>
          </Box>
        </Box>
      </Grid>
    </Box>
  );
}

const style = {
  page: {
    root: { bg: 'bg.subtle', color: 'fg', overflowWrap: 'anywhere' },
    grid: {
      maxWidth: '1240px',
      mx: 'auto',
      px: 'gutter',
      py: '72px',
      gap: 'clamp(32px, 5vw, 80px)',
      gridTemplateColumns: '260px minmax(0, 1fr)',
      alignItems: 'start',
      '@media (max-width: 1024px)': { gridTemplateColumns: 'minmax(0, 1fr)', py: '40px' },
    },
  },
  hero: {
    root: {
      bg: 'shell.footer',
      color: 'shell.text',
      backgroundImage: "url('/images/home/Petrus-pozadina.jpg')",
      backgroundSize: 'cover',
      borderBottom: '3px solid {colors.shell.gold}',
      px: 'gutter',
      py: 'clamp(48px, 7vw, 96px)',
    },
    content: { maxWidth: '920px', mx: 'auto', textAlign: 'center' },
    eyebrow: { fontSize: '11px', letterSpacing: '0.24em', color: 'shell.hover', mb: '24px' },
    title: {
      fontFamily: 'heading',
      fontWeight: '400',
      fontSize: 'clamp(1.85rem, 4vw, 3.1rem)',
      lineHeight: '1.3',
      textWrap: 'balance',
    },
    intro: {
      maxWidth: '760px',
      mx: 'auto',
      fontSize: 'clamp(0.95rem, 1.5vw, 1.1rem)',
      lineHeight: '1.85',
    },
  },
  contents: {
    root: {
      position: 'sticky',
      top: '128px',
      minWidth: '0',
      '@media (max-width: 1024px)': { position: 'static' },
    },
    navigation: { borderTop: '2px solid {colors.shell.gold}', pt: '24px' },
    title: { color: 'shell.footer', fontFamily: 'heading', fontSize: '18px', mb: '20px' },
    links: { flexDirection: 'column', gap: '4px' },
    link: {
      display: 'flex',
      alignItems: 'baseline',
      gap: '12px',
      py: '10px',
      fontSize: '14px',
      lineHeight: '1.6',
      color: 'fg.muted',
      _hover: { color: 'accent.fg', transform: 'translateX(3px)' },
    },
    number: { color: 'accent.fg', fontSize: '11px', flexShrink: '0' },
  },
  article: {
    root: {
      minWidth: '0',
      bg: 'bg.panel',
      px: 'clamp(24px, 4vw, 56px)',
      py: 'clamp(28px, 4vw, 56px)',
      border: '1px solid {colors.border}',
      boxShadow: '0 12px 40px {colors.shell.shadow}',
    },
    section: {
      scrollMarginTop: '128px',
      pb: '32px',
      mb: '32px',
      borderBottom: '1px solid {colors.border}',
      _last: { borderBottom: '0' },
    },
    heading: { gap: '14px', alignItems: 'baseline', mb: '20px' },
    number: { color: 'accent.fg', fontSize: '12px', flexShrink: '0' },
    title: {
      fontFamily: 'heading',
      fontWeight: '400',
      fontSize: 'clamp(1.2rem, 2.2vw, 1.6rem)',
      lineHeight: '1.45',
      color: 'shell.footer',
    },
    paragraph: { fontSize: '16px', lineHeight: '1.85', mb: '16px', whiteSpace: 'pre-line' },
    list: { paddingLeft: '22px', listStyleType: 'disc', marginBlock: '16px' },
    item: {
      display: 'list-item',
      fontSize: '16px',
      lineHeight: '1.85',
      mb: '12px',
      _marker: { color: 'accent.fg' },
    },
    link: { color: 'accent.fg', textDecoration: 'underline', _hover: { color: 'shell.footer' } },
  },
  contact: {
    root: {
      bg: 'shell.footer',
      color: 'shell.text',
      padding: 'clamp(20px, 3vw, 32px)',
      borderTop: '2px solid {colors.shell.gold}',
    },
    title: {
      fontFamily: 'heading',
      fontWeight: '400',
      fontSize: '20px',
      lineHeight: '1.5',
      mb: '16px',
    },
    links: { flexDirection: 'column', gap: '12px', alignItems: 'start' },
    link: { fontSize: '15px', _hover: { color: 'shell.hover' } },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
