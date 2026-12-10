import { Box, Flex, Grid, Heading, type SystemStyleObject, Text } from '@/components/ui/chakra';
import copy from '@/content/breakfast.json';
import { breakfastLayout, eggDishId } from '@/content/breakfast-layout';
import type { Locale } from '@/i18n/routing';
import type { MenuNode } from '@/lib/menu/types';
import { barSerif } from '@/theme/bar-font';

import { MenuDivider as Divider } from './menu-divider';
import { MenuProductCard } from './menu-product-card';

export async function BreakfastContent({
  locale,
  node,
  segments,
}: {
  locale: Locale;
  node: MenuNode;
  segments: string[];
}) {
  const data = copy[locale];
  const items = node.items.filter(
    (item) => item.id !== eggDishId && item.titles[locale] && item.slugs[locale],
  );

  function dish(item: MenuNode) {
    const presentation = breakfastLayout[item.id];

    return (
      <MenuProductCard
        key={item.id}
        item={item}
        locale={locale}
        segments={segments}
        variant={presentation?.featured ? 'feature' : 'list'}
        imageFirst={presentation?.imageFirst !== false}
        headingLevel="h3"
      />
    );
  }

  return (
    <Box sx={style.page.root} className={barSerif.variable} data-component="breakfast-page">
      <Box sx={style.page.intro}>
        <Heading as="h1" sx={style.section.title}>
          {node.titles[locale]}
        </Heading>
        <Text sx={style.section.notice}>{data.notice}</Text>
      </Box>
      <Divider />
      <Box sx={style.eggs.root} data-component="breakfast-eggs">
        <Heading as="h2" sx={style.eggs.title}>
          {data.omelette.title}
        </Heading>
        <Text sx={style.eggs.description}>{data.omelette.paragraphs[0]}</Text>
        <Text sx={style.eggs.price}>{data.omelette.paragraphs[1]}</Text>
        <Heading as="h3" sx={style.eggs.additionsTitle}>
          {data.additionsTitle}
        </Heading>
        <Grid sx={style.eggs.columns}>
          {data.additions.map((group) => (
            <Box key={group.title}>
              <Heading as="h4" sx={style.eggs.groupTitle}>
                {group.title}
              </Heading>
              {group.items.map((item) => (
                <Flex key={item.title} sx={style.eggs.addition}>
                  <Text>{item.title}</Text>
                  <Text sx={style.eggs.additionPrice}>{item.price}</Text>
                </Flex>
              ))}
            </Box>
          ))}
        </Grid>
      </Box>
      <Box sx={style.page.dishes}>
        {items
          .filter((item) => (breakfastLayout[item.id]?.section || 'breakfast') === 'breakfast')
          .map(dish)}
      </Box>
      {(['sandwiches', 'sweet'] as const).map((section) => {
        const sectionItems = items.filter((item) => breakfastLayout[item.id]?.section === section);

        return (
          sectionItems.length > 0 && (
            <Box as="section" key={section} aria-labelledby={`breakfast-${section}`}>
              <Divider />
              <Box sx={style.section.heading}>
                <Heading as="h2" id={`breakfast-${section}`} sx={style.section.title}>
                  {data[section].title}
                </Heading>
                <Text sx={style.section.notice}>{data[section].notice}</Text>
              </Box>
              <Divider />
              <Box sx={section === 'sandwiches' ? style.section.sandwiches : style.page.dishes}>
                {sectionItems.map(dish)}
              </Box>
            </Box>
          )
        );
      })}
    </Box>
  );
}

const style = {
  page: {
    root: {
      fontFamily: 'var(--font-petrus-bar-serif), Georgia, serif',
      paddingBottom: '30px',
      '& h1, & h2, & h3, & h4': { fontFamily: 'inherit' },
      '@media (max-width: 1199px)': { padding: '20px 20px 30px' },
      '@media (max-width: 640px)': { padding: '20px 10px 30px' },
    },
    intro: { padding: '20px 20px 0 50px', '@media (max-width: 1199px)': { padding: '20px 0 0' } },
    dishes: { padding: '0 10px' },
  },
  section: {
    title: {
      fontSize: '30px',
      lineHeight: '1.2',
      fontWeight: '400',
      textTransform: 'uppercase',
      '@media (max-width: 1024px)': { fontSize: '26px' },
      '@media (max-width: 640px)': { fontSize: '24px' },
    },
    notice: {
      fontSize: '18px',
      lineHeight: '27px',
      fontStyle: 'italic',
      color: 'shell.gold',
      marginTop: '6px',
    },
    heading: {
      padding: '20px 38px 0',
      marginBlock: '20px',
      '@media (max-width: 640px)': { paddingInline: '10px' },
    },
    sandwiches: { padding: '32px 42px', '@media (max-width: 640px)': { padding: '32px' } },
  },
  eggs: {
    root: { padding: '10px 30px 40px', '@media (max-width: 640px)': { padding: '10px 10px 30px' } },
    title: {
      textAlign: 'center',
      fontSize: '30px',
      fontWeight: '400',
      lineHeight: '1.2',
      marginBottom: '16px',
      '@media (max-width: 640px)': { fontSize: '24px' },
    },
    description: {
      textAlign: 'center',
      fontSize: '22px',
      lineHeight: '1.5',
      marginBottom: '14px',
      '@media (max-width: 640px)': { fontSize: '18px' },
    },
    price: { textAlign: 'center', fontSize: '22px', fontWeight: '700', marginBottom: '12px' },
    additionsTitle: {
      fontSize: '24px',
      lineHeight: '1.2',
      fontWeight: '400',
      paddingLeft: '10px',
      marginBottom: '30px',
    },
    columns: {
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gap: '40px',
      '@media (max-width: 640px)': { gridTemplateColumns: 'minmax(0, 1fr)', gap: '30px' },
    },
    groupTitle: { fontSize: '20px', fontWeight: '400', lineHeight: '24px', marginBottom: '12px' },
    addition: {
      justifyContent: 'space-between',
      gap: '8px',
      fontSize: '18px',
      lineHeight: '28px',
      marginBottom: '8px',
      '& p': { lineHeight: 'inherit' },
    },
    additionPrice: { whiteSpace: 'nowrap' },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
