// Functional tests for publitick.github.io
const { test, expect } = require('@playwright/test');

const pages = [
  { path: '/', lang: 'es', h1: /PUBLI.TIKA/ },
  { path: '/en/', lang: 'en', h1: /PUBLI.TIKA/ },
  { path: '/fr/', lang: 'fr', h1: /PUBLI.TIKA/ },
  { path: '/contacto/', lang: 'es', h1: 'Contacto' },
  { path: '/en/contact/', lang: 'en', h1: 'Contact' },
  { path: '/fr/contact/', lang: 'fr', h1: 'Contact' },
];

const contactPages = [
  { path: '/contacto/', open: 'Escribirnos', accept: 'Aceptar y abrir', cancel: 'Cancelar' },
  { path: '/en/contact/', open: 'Write to us', accept: 'Accept and open', cancel: 'Cancel' },
  { path: '/fr/contact/', open: 'Nous écrire', accept: 'Accepter et ouvrir', cancel: 'Annuler' },
];

// Remember every request to Google, so tests can check nothing goes there by surprise.
function watchGoogle(page) {
  const calls = [];
  page.on('request', (req) => {
    if (/google(apis)?\.com|gstatic\.com/.test(req.url())) calls.push(req.url());
  });
  return calls;
}

test.describe('every page', () => {
  for (const p of pages) {
    test(`${p.path} loads without errors or Google calls`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      const google = watchGoogle(page);

      const response = await page.goto(p.path);
      expect(response.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', p.lang);
      await expect(page.locator('h1')).toHaveText(p.h1);
      await expect(page.locator('footer .footer-email')).toHaveAttribute('href', 'mailto:hello@publietika.com');

      expect(errors, 'browser errors').toEqual([]);
      expect(google, 'requests to Google').toEqual([]);
    });

    test(`${p.path} uses the local fonts`, async ({ page }) => {
      await page.goto(p.path);
      await page.evaluate(() => document.fonts.ready);
      const loaded = await page.evaluate(() =>
        [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')));
      expect(loaded).toContain('Open Sans');
      expect(loaded).toContain('Courier Prime');
    });
  }
});

test.describe('menus', () => {
  test('main menu goes from home to contact and back', async ({ page }) => {
    await page.goto('/');
    const menu = page.getByRole('navigation', { name: 'Menú' });
    await expect(menu.getByRole('link', { name: 'Inicio' })).toHaveAttribute('aria-current', 'page');

    await menu.getByRole('link', { name: 'Contacto' }).click();
    await expect(page).toHaveURL(/\/contacto\/$/);
    await expect(menu.getByRole('link', { name: 'Contacto' })).toHaveAttribute('aria-current', 'page');

    await menu.getByRole('link', { name: 'Inicio' }).click();
    await expect(page).toHaveURL(/127\.0\.0\.1:8099\/$/);
  });

  test('language menu keeps you on the same page', async ({ page }) => {
    await page.goto('/contacto/');
    await page.getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(/\/en\/contact\/$/);
    await page.getByRole('link', { name: 'Français' }).click();
    await expect(page).toHaveURL(/\/fr\/contact\/$/);
    await page.getByRole('link', { name: 'Español' }).click();
    await expect(page).toHaveURL(/\/contacto\/$/);
  });

  test('desktop: languages on the right, on the same line as the menu', async ({ page, isMobile }) => {
    test.skip(isMobile, 'phones stack the two menus');
    await page.goto('/');
    const menu = await page.locator('.site-menu').boundingBox();
    const langs = await page.locator('.language-switcher').boundingBox();
    expect(Math.abs((menu.y + menu.height / 2) - (langs.y + langs.height / 2))).toBeLessThan(5);
    expect(langs.x).toBeGreaterThan(menu.x + menu.width);
  });
});

test.describe('page width', () => {
  for (const p of pages) {
    test(`${p.path} is at most 1280px wide on a big screen`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'big screens only');
      await page.setViewportSize({ width: 2560, height: 1000 });
      await page.goto(p.path);
      const width = await page.evaluate(() => document.body.getBoundingClientRect().width);
      expect(width).toBeLessThanOrEqual(1280);
    });

    test(`${p.path} has no sideways scrolling at 320px`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto(p.path);
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
          .map((el) => el.tagName + (el.className ? '.' + el.className : '')));
      expect(overflow, 'elements wider than the screen').toEqual([]);
    });
  }
});

test.describe('contact form with consent', () => {
  for (const c of contactPages) {
    test(`${c.path}: cancel loads nothing from Google`, async ({ page }) => {
      const google = watchGoogle(page);
      await page.goto(c.path);
      await page.getByRole('button', { name: c.open }).click();
      await expect(page.getByRole('dialog')).toBeVisible();

      await page.getByRole('button', { name: c.cancel }).click();
      await expect(page.getByRole('dialog')).toBeHidden();
      await expect(page.locator('#form-slot iframe')).toHaveCount(0);
      expect(google).toEqual([]);
    });

    test(`${c.path}: accept loads the Google Form (fake Google in tests)`, async ({ page }) => {
      // Tests never reach the real Google: a fake page answers instead.
      await page.route(/docs\.google\.com/, (route) =>
        route.fulfill({ contentType: 'text/html', body: '<h1>Fake Google Form</h1>' }));
      await page.goto(c.path);
      await page.getByRole('button', { name: c.open }).click();
      await page.getByRole('button', { name: c.accept }).click();

      await expect(page.getByRole('dialog')).toBeHidden();
      await expect(page.getByRole('button', { name: c.open })).toBeHidden();
      const iframe = page.locator('#form-slot iframe');
      await expect(iframe)
        .toHaveAttribute('src', /^https:\/\/docs\.google\.com\/forms\/d\/e\/.+\/viewform\?embedded=true$/);
      await expect(page.frameLocator('#form-slot iframe').getByText('Fake Google Form')).toBeVisible();
    });
  }
});

test.describe('files for search engines and AI', () => {
  test('every sitemap address works and has a markdown twin', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    const urls = [...xml.matchAll(/<loc>(.+?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(urls.length).toBe(6);
    for (const u of urls) {
      expect((await request.get(u)).status(), u).toBe(200);
      expect((await request.get(u + 'index.md')).status(), u + 'index.md').toBe(200);
    }
  });

  test('every page listed in llms.txt exists', async ({ request }) => {
    const txt = await (await request.get('/llms.txt')).text();
    const links = [...txt.matchAll(/\((https:\/\/publitick\.github\.io[^)]+)\)/g)].map((m) => new URL(m[1]).pathname);
    expect(links.length).toBeGreaterThan(0);
    for (const l of links) expect((await request.get(l)).status(), l).toBe(200);
  });

  for (const path of ['/', '/en/', '/fr/']) {
    test(`${path} has valid organization data (JSON-LD), without phone`, async ({ page }) => {
      await page.goto(path);
      const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
      expect(data['@type']).toBe('Organization');
      expect(data.name).toBe('PUBLIēTIKA');
      expect(data.telephone).toBeUndefined();
    });
  }
});
