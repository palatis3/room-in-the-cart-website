import { expect, test } from '@playwright/test';

const pages = {
  home: ['/', '/es/'],
  packs: ['/tools/pack-calculator/', '/es/herramientas/comparar-paquetes/'],
  shop: ['/grocery-list/', '/es/lista-del-super/'],
  inventory: ['/pantry-inventory/', '/es/inventario-de-despensa/'],
  meals: ['/meal-planner/', '/es/plan-de-comidas/'],
  recipes: ['/recipes/', '/es/recetas/'],
  receipts: ['/receipt-to-pantry/', '/es/del-ticket-a-la-despensa/'],
  contact: ['/contact/', '/es/contacto/'],
};

const locales = ['en-US', 'es-MX'];
const origin = 'https://roominthecart.com';

async function openPage(page, route) {
  const response = await page.goto(route);
  expect(response?.status(), route).toBe(200);
  await page.evaluate(() => document.fonts.ready);
}

async function expectReflow(page) {
  const issues = await page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(resolve));
    await document.fonts.ready;
    const { clientWidth, scrollWidth } = document.documentElement;
    const problems = [];
    if (scrollWidth > clientWidth + 1) problems.push(`Page width ${scrollWidth}, viewport ${clientWidth}`);
    // Check text too: clipping overflow at the root can disguise an off-screen heading.
    for (const heading of document.querySelectorAll('main h1, main h2, main h3')) {
      const range = document.createRange();
      range.selectNodeContents(heading);
      for (const rect of range.getClientRects()) {
        if (rect.width && (rect.left < -1 || rect.right > clientWidth + 1)) {
          problems.push(`Off-screen heading: ${heading.textContent.trim()}`);
          break;
        }
      }
    }
    return problems;
  });
  expect(issues, page.url()).toEqual([]);
}

async function checkRenderedImages(page) {
  const problems = await page.evaluate(async () => {
    const issues = [];
    for (const img of document.querySelectorAll('img[src], img[srcset]')) {
      if (!img.hasAttribute('alt')) issues.push(`Missing alt: ${img.outerHTML.slice(0, 130)}`);
      if (img.loading === 'lazy') img.loading = 'eager';
      try {
        await img.decode();
        if (!img.naturalWidth) issues.push(`Empty image: ${img.currentSrc}`);
      } catch {
        issues.push(`Image failed to decode: ${img.currentSrc || img.src}`);
      }
    }
    return issues;
  });
  expect(problems, page.url()).toEqual([]);
}

for (const [key, pair] of Object.entries(pages)) {
  for (const [index, route] of pair.entries()) {
    const locale = locales[index];
    test(`${key} renders in ${locale}, reflows and links to its translation`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => {
        if (new URL(response.url()).origin === new URL(page.url()).origin && response.status() >= 400) {
          errors.push(`${response.status()} ${response.url()}`);
        }
      });
      await page.setViewportSize({ width: 1440, height: 900 });
      await openPage(page, route);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page).toHaveTitle(/\S/);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', origin + route);
      await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /\bnoindex\b/i);
      const main = page.getByRole('main');
      await expect(main).toHaveCount(1);
      await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('banner')).toBeVisible();
      await expect(page.getByRole('contentinfo')).toBeVisible();
      await checkRenderedImages(page);
      await expectReflow(page);

      await page.setViewportSize({ width: 768, height: 1024 });
      await expectReflow(page);
      await page.setViewportSize({ width: 320, height: 568 });
      await checkRenderedImages(page);
      await expectReflow(page);
      await page.addStyleTag({ content: 'html {font-size:200% !important}' });
      await expectReflow(page);
      const switchLanguage = page.getByRole('banner').locator(`a[hreflang="${locales[1 - index]}"]`);
      await expect(switchLanguage).toBeVisible();
      await switchLanguage.click();
      await expect(page).toHaveURL(url => url.pathname === pair[1 - index]);
      await expect(page.locator('html')).toHaveAttribute('lang', locales[1 - index]);
      expect(errors).toEqual([]);
    });
  }
}

test('every public internal link and fragment has a destination', async ({ page }) => {
  const anchorsByPath = new Map();
  const links = [];
  for (const route of Object.values(pages).flat()) {
    await openPage(page, route);
    const inventory = await page.evaluate(() => ({
      ids: Array.from(document.querySelectorAll('[id]'), element => element.id),
      paths: Array.from(document.links, link => new URL(link.href))
        .filter(url => url.origin === location.origin || url.origin === 'https://roominthecart.com')
        .map(url => ({ pathname: url.pathname, fragment: decodeURIComponent(url.hash.slice(1)) })),
    }));
    anchorsByPath.set(route, new Set(inventory.ids));
    for (const link of inventory.paths) links.push({ from: route, ...link });
  }
  const checkedAssets = new Set();
  for (const { from, pathname, fragment } of links) {
    if (pathname.startsWith('/assets/')) {
      if (!checkedAssets.has(pathname)) {
        expect((await page.request.get(pathname)).ok(), `${from} → ${pathname}`).toBe(true);
        checkedAssets.add(pathname);
      }
    } else {
      expect(anchorsByPath.has(pathname), `${from} → ${pathname}`).toBe(true);
      if (fragment) {
        expect(anchorsByPath.get(pathname).has(fragment), `${from} → ${pathname}#${fragment}`).toBe(true);
      }
    }
  }
});

for (const [index, locale] of locales.entries()) {
  test(`keyboard skip, menu and navigation in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openPage(page, pages.home[index]);
    const header = page.getByRole('banner');
    await page.keyboard.press('Tab');
    const skip = page.locator('a[href="#main"]').first();
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();

    const menu = header.locator('details');
    const trigger = menu.locator('summary');
    await expect(trigger).toHaveAccessibleName(index ? /menú/i : /menu/i);
    await expect(menu.getByRole('navigation')).toBeHidden();
    await trigger.focus();
    await page.keyboard.press('Enter');
    const nav = menu.getByRole('navigation');
    await expect(nav).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(nav.getByRole('link').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Space');
    const calculatorLink = nav.locator(`a[href^="${pages.packs[index]}"]`);
    await expect(calculatorLink).toHaveAccessibleName(/\S/);
    await calculatorLink.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(url => url.pathname === pages.packs[index]);
  });

  test(`enlarged screenshot is keyboard accessible in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, pages.home[index]);
    const opener = page.getByRole('main').locator('[data-zoom]').first();
    await expect(opener).toHaveAccessibleName(/\S/);
    await opener.focus();
    await page.keyboard.press('Enter');
    const viewer = page.getByRole('dialog');
    await expect(viewer).toBeVisible();
    await expect(viewer).toHaveAccessibleName(/\S/);
    const close = viewer.getByRole('button', { name: /close|cerrar/i });
    await expect(close).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await expect(opener).toBeFocused();
    await opener.click();
    await close.click();
    await expect(opener).toBeFocused();
  });

  test(`pack prices and checkout totals change independently in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openPage(page, pages.packs[index] + '#pack-calculator');
    const calculator = page.locator('#pack-calculator');
    const currency = calculator.locator('#pack-currency');
    await expect(currency).toHaveValue(index ? 'MXN' : 'USD');
    const submit = calculator.getByRole('button', { name: index ? 'Comparar paquetes' : 'Compare packs', exact: true });
    const summary = calculator.getByRole('status');
    const a = calculator.getByRole('row').filter({ has: page.getByRole('rowheader', { name: /(?:pack|paquete) A/i }) });
    const b = calculator.getByRole('row').filter({ has: page.getByRole('rowheader', { name: /(?:pack|paquete) B/i }) });
    await calculator.locator('#pack-mode-whole').check();
    await calculator.locator('#pack-need').fill('6');
    await submit.click();
    await expect(a).toContainText(index ? /32[.,]00/ : /2[.,]40/);
    await expect(b).toContainText(index ? /48[.,]00/ : /3[.,]60/);
    await expect(summary).toContainText(/(?:pack|paquete) A/i);
    await calculator.locator('#pack-need').fill('12');
    await submit.click();
    await expect(a).toContainText(index ? /64[.,]00/ : /4[.,]80/);
    await expect(summary).toContainText(/(?:pack|paquete) B/i);
    await calculator.locator('#pack-mode-unit').check();
    await expect(summary).toContainText(/(?:pack|paquete) B/i);
    await expectReflow(page);

    await currency.selectOption(index ? 'USD' : 'MXN');
    for (const field of ['priceA', 'priceB']) await expect(calculator.locator('#pack-' + field)).toHaveValue('');
    await expect(calculator.locator('#pack-need')).toHaveValue('12');
    await submit.click();
    await expect(calculator.locator('#pack-priceA')).toBeFocused();
    await expect(calculator.locator('#pack-priceA')).toHaveAttribute('aria-invalid', 'true');
    await calculator.locator('#pack-priceA').fill('2.40');
    await calculator.locator('#pack-priceB').fill('4.80');
    await submit.click();
    await expect(calculator.locator('#pack-priceA')).not.toHaveAttribute('aria-invalid', 'true');
    await expect(summary).toContainText(index ? /igual|mism[oa]|empat|amb[oa]s/i : /both|same|tie|equal/i);
  });

  test(`guide and calculator print in ${locale}`, async ({ page }) => {
    for (const route of [pages.shop[index], pages.inventory[index], pages.packs[index]]) {
      await page.emulateMedia({ media: 'screen' });
      await openPage(page, route);
      const worksheet = page.locator('#worksheet');
      const quantity = worksheet.getByRole('textbox').last();
      if (route !== pages.packs[index]) {
        await expect(quantity).toHaveAccessibleName(/\S/);
        await quantity.fill(index ? '2 bolsas' : '2 bags');
        if (route === pages.shop[index]) await worksheet.getByRole('checkbox').first().check();
      }
      const print = page.getByRole('button', { name: /print|imprim/i });
      await expect(print.first()).toBeVisible();
      await page.evaluate(() => { window.print = () => { document.body.dataset.printCalled = 'yes'; }; });
      await print.first().click();
      await expect(page.locator('body')).toHaveAttribute('data-print-called', 'yes');
      await page.emulateMedia({ media: 'print' });
      await expect(page.getByRole('banner')).toBeHidden();
      await expect(page.getByRole('contentinfo')).toBeHidden();
      await expect(page.getByRole('main')).toBeVisible();
      await expect(print.first()).toBeHidden();
      if (route === pages.packs[index]) {
        await expect(page.locator('#pack-calculator table')).toBeVisible();
      } else {
        await expect(worksheet.getByRole('table')).toBeVisible();
        await expect(quantity).toBeVisible();
        await expect(quantity).toHaveValue(index ? '2 bolsas' : '2 bags');
        if (route === pages.shop[index]) await expect(worksheet.getByRole('checkbox').first()).toBeChecked();
      }
    }
  });
}

test('compatible pack sizes convert and the draft follows an intentional language switch', async ({ page, context }) => {
  await openPage(page, pages.packs[0] + '#pack-calculator');
  const calculator = page.locator('#pack-calculator');
  await calculator.locator('#pack-unit').selectOption('g');
  await calculator.locator('#pack-need').fill('750');
  await calculator.locator('#pack-sizeA').fill('500');
  await calculator.locator('#pack-unitA').selectOption('g');
  await calculator.locator('#pack-priceA').fill('3');
  await calculator.locator('#pack-sizeB').fill('1');
  await calculator.locator('#pack-unitB').selectOption('kg');
  await calculator.locator('#pack-priceB').fill('5');
  await calculator.getByRole('button', { name: 'Compare packs', exact: true }).click();
  await expect(calculator.getByRole('status')).toContainText(/pack B/i);
  await expect(calculator.locator('tr[data-offer=A]')).toContainText(/6[.,]00/);
  await expect(calculator.locator('tr[data-offer=B]')).toContainText(/5[.,]00/);
  await expect(calculator.locator('tr[data-offer=A]')).toContainText('250');
  await page.getByRole('banner').locator('a[hreflang="es-MX"]').click();
  await expect(page).toHaveURL(url => url.pathname === pages.packs[1] && url.hash === '#pack-calculator');
  for (const [field, value] of Object.entries({ currency: 'USD', need: '750', unit: 'g', unitA: 'g', unitB: 'kg', priceA: '3', priceB: '5' })) {
    await expect(calculator.locator('#pack-' + field)).toHaveValue(value);
  }
  await expect(calculator.getByRole('status')).toContainText(/paquete B/i);

  const fresh = await context.newPage();
  await openPage(fresh, pages.packs[1] + '#pack-calculator');
  await expect(fresh.locator('#pack-currency')).toHaveValue('MXN');
  await expect(fresh.locator('#pack-need')).not.toHaveValue('750');
});

test.describe('touch and display preferences', () => {
  test.use({ hasTouch: true, isMobile: true, forcedColors: 'active', reducedMotion: 'reduce' });

  for (const [index, locale] of locales.entries()) {
    test(`touch egg example and calculator tolerate text spacing in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await openPage(page, pages.home[index]);
      const six = page.getByRole('radio', { name: index ? '6 huevos' : '6 eggs' });
      const twelve = page.getByRole('radio', { name: index ? '12 huevos' : '12 eggs' });
      const result = page.locator('[data-egg-demo] [aria-live=polite]');
      await expect(six).toBeChecked();
      await twelve.tap();
      await expect(twelve).toBeChecked();
      await expect(result).toContainText(index ? /MXN\s*48/ : /USD\s*3[.,]60/);
      await six.tap();
      await expect(result).toContainText(index ? /MXN\s*32/ : /USD\s*2[.,]40/);
      await expectReflow(page);
      await openPage(page, pages.packs[index]);
      await page.addStyleTag({ content: `
        * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
        p { margin-block-end: 2em !important; }`
      });
      await page.setViewportSize({ width: 667, height: 375 });
      await expectReflow(page);
      await page.setViewportSize({ width: 320, height: 568 });
      await expectReflow(page);
      await page.getByRole('button', { name: index ? 'Comparar paquetes' : 'Compare packs', exact: true }).tap();
      await expect(page.locator('#pack-calculator').getByRole('status')).toContainText(/(?:pack|paquete) A/i);
    });
  }
});

test.describe('progressive enhancement', () => {
  test.use({ javaScriptEnabled: false });
  for (const [index, locale] of locales.entries()) {
    test(`worked example is readable without scripts in ${locale}`, async ({ page }) => {
      await openPage(page, pages.packs[index]);
      const calculator = page.locator('#pack-calculator');
      await expect(calculator.getByRole('table')).toBeVisible();
      await expect(calculator.getByRole('rowheader')).toHaveCount(2);
      await expect(calculator).toContainText(index ? 'MXN' : 'USD');
    });
  }
});

test('error document works in a narrow viewport and also stays outside the index', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openPage(page, '/404.html');
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /\bnoindex\b/i);
  await expectReflow(page);
});
