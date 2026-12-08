import { expect, test } from '@playwright/test';

const gold = 'rgb(171, 122, 43)';
const paths = {
  sr: {
    contact: 'kontakt',
    gallery: 'galerija',
    menu: 'jelovnik',
    privacy: 'politika-privatnosti',
  },
  en: { contact: 'contact', gallery: 'gallery', menu: 'menu', privacy: 'privacy-policy' },
  hu: {
    contact: 'kapcsolat',
    gallery: 'galeria',
    menu: 'etlap',
    privacy: 'adatvedelmi-tajekoztato',
  },
  de: { contact: 'kontakt', gallery: 'galerie', menu: 'speisekarte', privacy: 'datenschutz' },
  ru: {
    contact: 'kontakty',
    gallery: 'galereya',
    menu: 'menyu',
    privacy: 'politika-konfidentsialnosti',
  },
};

for (const [locale, slugs] of Object.entries(paths)) {
  test(`active navigation follows translated routes on desktop and mobile in ${locale}`, async ({
    page,
  }) => {
    await page.route('https://www.google.com/maps/embed**', (route) => route.abort());
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`/${locale}/${slugs.contact}?from=navigation#contact-details`);
    const header = page.getByRole('banner');
    const footer = page.getByRole('contentinfo');
    for (const region of [header, footer]) {
      const current = region.locator('a[aria-current="page"]');
      await expect(current).toHaveCount(1);
      await expect(current).toHaveAttribute('href', `/${locale}/${slugs.contact}`);
      await expect(current).toHaveCSS('color', gold);
    }
    await header.locator(`a[href="/${locale}/${slugs.gallery}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/${slugs.gallery}$`));
    for (const region of [header, footer]) {
      await expect(region.locator('a[aria-current="page"]')).toHaveAttribute(
        'href',
        `/${locale}/${slugs.gallery}`,
      );
      await expect(region.locator('a[aria-current="page"]')).toHaveCSS('color', gold);
      await expect(region.locator(`a[href="/${locale}/${slugs.contact}"]`)).not.toHaveAttribute(
        'aria-current',
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await header.getByRole('button').last().click();
    const drawer = page.getByRole('dialog');
    await expect(drawer.locator('a[aria-current="page"]')).toHaveAttribute(
      'href',
      `/${locale}/${slugs.gallery}`,
    );
    await expect(drawer.locator('a[aria-current="page"]')).toHaveCSS('color', gold);
    await drawer.locator(`a[href="/${locale}/${slugs.menu}"]`).click();
    await expect(drawer).not.toBeVisible();
    await header.getByRole('button').first().click();
    await expect(drawer.locator('a[aria-current="page"]')).toHaveAttribute(
      'href',
      `/${locale}/${slugs.menu}`,
    );
    await expect(drawer.locator('a[aria-current="page"]')).toHaveCSS('color', gold);
    await drawer.locator(`a[href="/${locale}/bar"]`).click();
    await expect(drawer).not.toBeVisible();
    await expect(footer.locator('a[aria-current="page"]')).toHaveAttribute(
      'href',
      `/${locale}/bar`,
    );
    await footer.locator(`a[href="/${locale}/${slugs.privacy}"]`).click();
    await expect(footer.locator('a[aria-current="page"]')).toHaveAttribute(
      'href',
      `/${locale}/${slugs.privacy}`,
    );
    await expect(footer.locator('a[aria-current="page"]')).toHaveCSS('color', gold);
    await expect(header.locator('a[aria-current="page"]')).toHaveCount(0);
    await page.goto(`/${locale}`);
    await expect(header.locator('a[aria-current="page"]')).toHaveCount(0);
    await expect(footer.locator('a[aria-current="page"]')).toHaveCount(0);
  });
}
