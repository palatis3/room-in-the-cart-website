import { expect, test } from '@playwright/test';

const pages = {
  restock: ['/tools/pantry-restock-checklist/', '/es/herramientas/que-falta-en-la-despensa/'],
  secondstore: ["/tools/second-store-trip-calculator/", "/es/herramientas/conviene-ir-a-otra-tienda/"],
  home: ['/', '/es/'],
  packs: ['/tools/pack-calculator/', '/es/herramientas/comparar-paquetes/'],
  estimate: ['/tools/grocery-cost-estimator/', '/es/herramientas/calcular-gasto-del-super/'],
  scaler: ['/tools/recipe-scaler/', '/es/herramientas/calculadora-de-porciones/'],
  pickup: ['/grocery-pickup-shortages/', '/es/compra-del-super-incompleta/'],
  features: ['/features/', '/es/funciones/'],
  free: ['/free/', '/es/plan-gratis/'],
  household: ['/household/', '/es/plan-hogar/'],
  food: ['/iphone/food-inventory/', '/es/iphone/inventario-de-alimentos/'],
  library: ['/iphone/recipe-organizer/', '/es/iphone/organizador-de-recetas/'],
  shopping: ['/iphone/grocery-shopping/', '/es/iphone/compras-del-super/'],
  shop: ['/grocery-list/', '/es/lista-del-super/'],
  inventory: ['/pantry-inventory/', '/es/inventario-de-despensa/'],
  meals: ['/meal-planner/', '/es/plan-de-comidas/'],
  recipes: ['/recipes/', '/es/recetas/'],
  receipts: ['/receipt-to-pantry/', '/es/del-ticket-a-la-despensa/'],
  batch: ["/iphone/batch-cooking-planner/", "/es/iphone/plan-de-cocina-por-lotes/"],
  pricebook: ["/iphone/grocery-price-book/", "/es/iphone/historial-de-precios-del-super/"],
  period: ["/iphone/weekly-grocery-budget/", "/es/iphone/presupuesto-semanal-del-super/"],
  shared: ["/iphone/shared-grocery-list/", "/es/iphone/lista-del-super-compartida/"],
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
      // A carousel slide is its own reading area, including when scrolled offscreen.
      const slide = heading.closest('[data-feature-slider][data-ready] .hf-slide');
      const bounds = slide?.getBoundingClientRect() ?? { left: 0, right: clientWidth };
      for (const rect of range.getClientRects()) {
        if (rect.width && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1)) {
          problems.push(`Off-screen heading: ${heading.textContent.trim()}`);
          break;
        }
      }
    }
    for (const control of document.querySelectorAll('main input, main select, main button, main textarea, main summary')) {
      const rect = control.getBoundingClientRect();
      if (rect.width >= 8 && rect.height >= 8 && (rect.left < -1 || rect.right > clientWidth + 1)) {
        problems.push(`Off-screen control: ${control.id || control.name || control.textContent.trim().slice(0, 40)}`);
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
      for (const role of ['link', 'button', 'textbox', 'spinbutton', 'combobox', 'radio', 'checkbox']) {
        await expect(page.getByRole(role, { name: '', exact: true }), `${route} unnamed ${role}`).toHaveCount(0);
      }
      if (key === 'food' || key === 'free') {
        for (const link of await main.locator('a[data-zoom]').all()) {
          // A shopper using voice control must be able to say the action printed beside the image.
          const action = await link.evaluate(element => {
            const copy = element.cloneNode(true);
            copy.querySelectorAll('[aria-hidden="true"]').forEach(node => node.remove());
            return copy.textContent.replace(/\s+/g, ' ').trim();
          });
          if (action) await expect(link).toHaveAccessibleName(new RegExp(RegExp.escape(action), 'i'));
        }
      }
      await checkRenderedImages(page);
      await expectReflow(page);

      await page.setViewportSize({ width: 768, height: 1024 });
      await expectReflow(page);
      await page.setViewportSize({ width: 320, height: 568 });
      await checkRenderedImages(page);
      await expectReflow(page);
      const settings = await page.context().newCDPSession(page);
      await settings.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
      await expect(page.locator('html')).toHaveCSS('font-size', '32px');
      if (key === 'meals') {
        const editor = page.locator('details[data-night="0"]');
        if (await editor.getAttribute('open') === null) await editor.locator('summary').click();
        await expect(editor.locator('[name="servings"]')).toBeVisible();
      }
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
  // This test navigates every localized page and fetches each linked asset.
  test.setTimeout(90_000);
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

    const menu = header.locator('.site-menu');
    const trigger = menu.locator(':scope > summary');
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
    for (const path of [pages.features[index], pages.home[index] + '#household', pages.contact[index]]) {
      await expect(nav.locator(`a[href="${path}"]`)).toBeVisible();
    }
    await nav.locator(`a[href="${pages.features[index]}"]`).press('Enter');
    await expect(page).toHaveURL(url => url.pathname === pages.features[index]);
    const directory = page.locator('.fl-directory');
    const calculatorLink = directory.locator(`a[href^="${pages.packs[index]}"]`);
    await expect(calculatorLink).toHaveAccessibleName(/\S/);
    await calculatorLink.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(url => url.pathname === pages.packs[index]);
  });

  test(`desktop Tools opens the local pack and trip calculators from the keyboard in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openPage(page, pages.home[index]);
    const bar = page.getByRole('banner');
    for (const path of [pages.shop[index] + '#worksheet', pages.features[index], pages.home[index] + '#household', pages.contact[index]]) {
      await expect(bar.locator(`a[href="${path}"]:visible`)).toBeInViewport();
    }
    const trigger = bar.getByRole('link', { name: index ? 'Herramientas' : 'Tools', exact: true });
    await trigger.press('Enter');
    await expect(page).toHaveURL(url => url.pathname === pages.features[index]);
    const tools = page.locator('.fl-directory');
    const packLink = tools.locator(`a[href="${pages.packs[index]}"]`);
    const estimateLink = tools.locator(`a[href="${pages.estimate[index]}"]`);
    await expect(packLink).toBeVisible();
    await expect(estimateLink).toBeVisible();
    await estimateLink.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(url => url.pathname === pages.estimate[index]);
  });

  test(`opening view leads to dinner, the tortilla reservation and both plans in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, pages.home[index]);
    const hero = page.locator('.market-lead');
    await expect(hero.getByRole('heading', { level: 1 })).toBeInViewport();
    const dinner = page.locator('[data-dinner-demo]');
    const phone = page.locator('.hp-phone img');
    await expect(phone).toHaveAttribute('alt', /\S/);
    await expect(phone).toHaveAttribute('src', new RegExp('/screens/' + locale + '/'));
    await expect(dinner.locator('[data-available]')).toHaveText('6');
    const initial = dinner.getByRole('radio', {name:'4', exact:true});
    const start = hero.locator('.market-primary');
    await expect(start).toBeInViewport({ ratio: 1 });
    await start.click();
    await expect(page.locator('#dinner')).toBeInViewport();
    await initial.focus();
    await expect(initial).toBeInViewport();
    await initial.press('ArrowRight');
    await expect(dinner.locator('[data-missing]')).toHaveText('4');
    await page.keyboard.press('ArrowLeft');
    const reserve = dinner.getByRole('checkbox');
    await expect(reserve).toBeChecked();
    await reserve.uncheck();
    await expect(dinner.locator('[data-missing]')).toHaveText('0');
    await expect(dinner.getByRole('status')).toContainText(index ? /alcanza/ : /just enough/);
    await expect(dinner.getByRole('checkbox')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dinner.locator('[data-list-link]')).toBeFocused();
    await expect(dinner.locator('[data-list-link]')).toBeInViewport();
    expect(await dinner.locator('[data-list-link]').evaluate(link => {
      const destination = new URL(link.href);
      return destination.pathname + destination.search + destination.hash;
    })).toBe(`${pages.shop[index]}#worksheet`);
    const plans = page.locator('.hp-plan-row');
    for (const path of [pages.free[index], pages.household[index]]) {
      const link = plans.locator(`a[href="${path}"]`);
      await expect(link).toBeVisible();
      await expect(link).toHaveAccessibleName(/\S/);
    }
    await expect(page.locator('#guides')).toBeAttached();
    const household = page.locator('#household');
    await expect(household.getByRole('heading', { level: 2 })).toBeVisible();
    await expect(household).toContainText('49.99');
    await expect(household).toContainText(index ? /México/ : /Mexico/);
    await household.locator('#skip-dinner summary').click();
    await expect(household.locator('[data-skip-result]')).toContainText(index ? /No faltaban/ : /No extra/);
    const proof = page.locator('.hp-capture img');
    await expect(proof).toHaveAttribute('src', new RegExp('/screens/' + locale + '/pantry-use-review-detail-320.webp'));
    await expect(proof).toBeVisible();
    await expect(proof).toHaveAttribute('alt', /\S/);
  });

  test(`cost estimator preserves unknowns, recomputes the budget and prints in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, pages.estimate[index]);
    const tool = page.locator('#trip-estimator');
    const rows = tool.locator('[data-trip-row]');
    const subtotal = tool.locator('[data-subtotal]');
    const balance = tool.locator('[data-balance]');
    const missing = tool.locator('[data-missing]');
    const limit = tool.locator('#trip-limit');
    await expect(rows).toHaveCount(3);
    await expect(tool.getByRole('status')).toContainText(index ? /suma de los productos que ya tienen precio/i : /known subtotal/i);
    await expect(subtotal).toContainText(index ? /58[.,]00/ : /4[.,]90/);
    await expect(balance).toContainText(index ? /42[.,]00/ : /5[.,]10/);
    await expect(missing).toContainText(index ? /limones/i : /limes/i);
    const price = rows.nth(2).locator('[data-price]');
    await expect(price).toHaveAccessibleName(/\S/);
    await price.fill(index ? '12' : '1.10');
    await expect(subtotal).toContainText(index ? /70[.,]00/ : /6[.,]00/);
    await expect(balance).toContainText(index ? /30[.,]00/ : /4[.,]00/);
    await expect(missing).not.toContainText(index ? /limones/i : /limes/i);
    await tool.locator('[data-add]').click();
    await expect(rows).toHaveCount(4);
    const extra = rows.nth(3);
    await extra.locator('[data-item]').fill(index ? 'Aguacate' : 'Avocado');
    await extra.locator('[data-qty]').fill('2');
    await extra.locator('[data-price]').fill(index ? '25' : '3');
    await expect(subtotal).toContainText(index ? /120[.,]00/ : /12[.,]00/);
    await expect(balance).toContainText(index ? /20[.,]00/ : /2[.,]00/);
    await expect(tool.locator('[data-balance-label]')).toContainText(index ? /te pasas/i : /over/i);
    await extra.locator('[data-remove]').click();
    await expect(rows).toHaveCount(3);
    await expect(subtotal).toContainText(index ? /70[.,]00/ : /6[.,]00/);

    await page.evaluate(() => { window.print = () => { document.body.dataset.printRequested = 'yes'; }; });
    await tool.locator('[data-print-trip]').click();
    await expect(page.locator('body')).toHaveAttribute('data-print-requested', 'yes');
    await page.emulateMedia({ media: 'print' });
    await expect(subtotal).toBeVisible();
    await expect(page.getByRole('banner')).toBeHidden();
    await page.emulateMedia({ media: 'screen' });
    const item = await rows.first().locator('[data-item]').inputValue();
    const bought = await rows.first().locator('[data-qty]').inputValue();
    await tool.locator('#trip-currency').selectOption(index ? 'USD' : 'MXN');
    await expect(limit).toHaveValue('');
    await expect(rows.first().locator('[data-item]')).toHaveValue(item);
    await expect(rows.first().locator('[data-qty]')).toHaveValue(bought);
    for (const field of await rows.locator('[data-price]').all()) await expect(field).toHaveValue('');
    await expectReflow(page);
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
    if (index) {
      await expect(calculator.locator('#pack-unit')).toHaveValue('kg');
      await expect(calculator.locator('[data-offer="A"] [data-value="rate"]')).toHaveText(/MXN\s80\.00/);
      await expect(calculator.locator('[data-offer="B"] [data-value="rate"]')).toHaveText(/MXN\s70\.00/);
      await expect(calculator.locator('[data-offer="A"] [data-value="cost"]')).toHaveText(/MXN\s40\.00/);
      await expect(calculator.locator('[data-offer="B"] [data-value="cost"]')).toHaveText(/MXN\s28\.00/);
      await calculator.getByRole('button', { name: '6 huevos', exact: true }).click();
    }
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

  test(`a weekly dinner edit changes consolidated groceries and the printable plan in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPage(page, pages.meals[index] + '#weekly-menu');
    const week = page.locator('#weekly-menu');
    await expect(week.locator('details[data-night]')).toHaveCount(7);
    const monday = week.locator('details[data-night="0"]');
    const meal = index ? /enfrijoladas con queso fresco/i : /sheet-pan chicken and broccoli/i;
    await expect(monday.locator('summary')).toContainText(meal);
    const groceries = week.locator('#weekly-groceries');
    const target = groceries.locator(index ? '[data-grocery="each|tortillas de maíz"]' : '[data-grocery="lb|boneless chicken thighs"]');
    await expect(target.locator('[data-needed]')).toHaveAttribute('data-needed', index ? '26' : '1.5');
    if (index) {
      await expect(target.locator('[data-short]')).toHaveAttribute('data-short', '20');
      await expect(target.locator('[data-buy]')).toHaveAttribute('data-buy', '24');
    }
    if (await monday.getAttribute('open') === null) await monday.locator('summary').click();
    const servings = monday.locator('[name="servings"]');
    await expect(servings).toHaveAccessibleName(/\S/);
    await servings.selectOption('4');
    const title = index ? 'Cena del lunes' : 'Our Monday dinner';
    await monday.locator('[name="title"]').fill(title);
    await monday.locator('[data-save-night]').click();
    await expect(monday.locator('summary')).toContainText(title);
    await expect(target.locator('[data-needed]')).toHaveAttribute('data-needed', index ? '32' : '2.25');
    if (index) {
      await expect(target.locator('[data-short]')).toHaveAttribute('data-short', '26');
      await expect(target.locator('[data-buy]')).toHaveAttribute('data-buy', '36');
    }
    await week.locator('#wm-household').selectOption('3');
    await expect(target.locator('[data-needed]')).toHaveAttribute('data-needed', index ? '39' : '2.25');

    await page.evaluate(() => { window.print = () => { document.body.dataset.weekPrinted = 'yes'; }; });
    await week.locator('[data-weekly-print]').click();
    await expect(page.locator('body')).toHaveAttribute('data-week-printed', 'yes');
    await page.emulateMedia({ media: 'print' });
    await expect(target.locator('[data-buy]')).toBeVisible();
    await expect(page.getByRole('banner')).toBeHidden();
    await page.emulateMedia({ media: 'screen' });
    await page.reload();
    await expect(week.locator('#wm-household')).toHaveValue('3');
    await expect(monday.locator('summary')).toContainText(title);
  });

  test(`rice preset compares a common weight and enough whole packs in ${locale}`, async ({ page }) => {
    await openPage(page, pages.packs[index]);
    const tool = page.locator('#pack-calculator');
    await tool.locator('[data-sample=rice]').click();
    const a = tool.locator('tr[data-offer=A]');
    const b = tool.locator('tr[data-offer=B]');
    await expect(tool.locator('#pack-unit')).toHaveValue('kg');
    await expect(tool.getByRole('status')).toContainText(/(?:pack|paquete) B/i);
    // For 400 g, two 250 g packs and one 400 g pack meet the need.
    await expect(a).toContainText(index ? /40[.,]00/ : /3[.,]00/);
    await expect(b).toContainText(index ? /28[.,]00/ : /2[.,]00/);
    await tool.locator('#pack-mode-unit').check();
    await expect(a).toContainText(index ? /80[.,]0/ : /6[.,]0/);
    await expect(b).toContainText(index ? /70[.,]0/ : /5[.,]0/);
    await expect(tool.getByRole('status')).toContainText(/(?:pack|paquete) B/i);
  });

  test(`app evidence and recipe imports are available alongside their tasks in ${locale}`, async ({ page, context }) => {
    for (const [route, screen, before] of [
      [pages.shop[index], '08-beans-partial', '#worksheet'],
      [pages.inventory[index], 'build14-pantry', '#worksheet'],
      [pages.receipts[index], 'receipt-line-review', 'h1'],
    ]) {
      await openPage(page, route);
      const zoomStem = screen === 'build14-pantry' ? 'build14-pantry-1000' : screen;
      const source = `main figure a[data-zoom][href$="/screens/${locale}/${zoomStem}.webp"] img`;
      const img = page.locator(source).first();
      await expect(img).toHaveAttribute('src', new RegExp('/screens/' + locale + '/' + screen));
      await expect(img).toBeVisible();
      await expect(img).toHaveAttribute('alt', /\S/);
      if (route === pages.receipts[index]) {
        const full = page.locator('.fg-receipt-proof a[data-zoom]');
        await expect(img).toHaveAttribute('src', new RegExp(`/screens/${locale}/receipt-line-review-detail\\.webp$`));
        await expect(full).toHaveAttribute('href', new RegExp(`/screens/${locale}/receipt-line-review\\.webp$`));
        const caption = page.locator('.fg-receipt-proof figcaption');
        await expect(caption).toContainText(index ? '2 latas de frijoles negros' : '2 cans of black beans');
        await expect(caption).toContainText(index ? '1 en «Cantidad recibida» y 1 en «Cantidad utilizable»' : '1 for the amount actually received and 1 for the amount usable');
        await full.click();
        await expect(page.locator('#screen-dialog img')).toHaveAttribute('src', new RegExp(`/screens/${locale}/receipt-line-review\\.webp$`));
        await page.keyboard.press('Escape');
      }
      const beforeImage = await img.evaluate((image, selector) =>
        Boolean(document.querySelector(selector).compareDocumentPosition(image) & Node.DOCUMENT_POSITION_FOLLOWING), before);
      expect(beforeImage, route).toBe(true);
      const example = page.locator('#example');
      const imageBeforeExample = await example.evaluate((section, source) =>
        Boolean(document.querySelector(source).compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING),
      source);
      expect(imageBeforeExample, route).toBe(route === pages.shop[index]);
    }
    await openPage(page, pages.recipes[index]);
    const card = page.locator('#recipe-card');
    const data = JSON.parse(await card.locator('script[type="application/ld+json"]').textContent());
    expect(data['@type']).toBe('Recipe');
    await expect(card.getByRole('heading', { level: 2 })).toHaveText(data.name);
    await expect(card.locator('ul li')).toHaveText(data.recipeIngredient);
    await expect(card.locator('ol li')).toHaveText(data.recipeInstructions);
    await expect(page.locator('#recipe-imports')).toBeVisible();
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await card.locator('[data-copy-recipe]').click();
    await expect(card.getByRole('status')).toContainText(index ? /copiado/i : /copied/i);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(origin + pages.recipes[index]);
  });

  test(`guide and calculator print in ${locale}`, async ({ page }) => {
    for (const route of [pages.shop[index], pages.inventory[index], pages.packs[index]]) {
      await page.emulateMedia({ media: 'screen' });
      await openPage(page, route);
      const worksheet = page.locator('#worksheet');
      const quantity = worksheet.getByRole('textbox').last();
      if (route !== pages.packs[index]) {
        const lines = worksheet.locator('tbody tr');
        const initialCount = await lines.count();
        await worksheet.locator('[data-add-line]').click();
        await expect(lines).toHaveCount(initialCount + 1);
        await expect(lines.last().getByRole('textbox').first()).toBeFocused();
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
    test(`touch dinner example and calculator tolerate text spacing in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await openPage(page, pages.home[index]);
      const demo = page.locator('[data-dinner-demo]');
      const four = demo.locator('input[name="diners"][value="4"]');
      const five = demo.locator('input[name="diners"][value="5"]');
      const missing = demo.locator('[data-missing]');
      await expect(four).toHaveAccessibleName(/4|four|cuatro/i);
      await expect(five).toHaveAccessibleName(/5|five|cinco/i);
      await expect(four).toBeChecked();
      await expect(missing).toContainText(/\b2\b/);
      await five.tap();
      await expect(five).toBeChecked();
      await expect(missing).toContainText(/\b4\b/);
      await demo.getByRole('checkbox').uncheck();
      await expect(missing).toContainText(/\b2\b/);
      await page.locator('.switch-lang').tap();
      await expect(page.locator('html')).toHaveAttribute('lang', locales[1 - index]);
      await expect(demo.getByRole('checkbox')).not.toBeChecked();
      await expect(five).toBeChecked();
      await expect(missing).toContainText(/\b2\b/);
      await demo.getByRole('checkbox').check();
      await four.tap();
      await expect(missing).toContainText(/\b2\b/);
      await expect(demo.getByRole('status')).toBeVisible();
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
      await expect(page.locator('#pack-calculator').getByRole('status')).toContainText(index ? /400 g \(paquete B\)/i : /6 eggs \(pack A\)/i);
    });
  }
});

test.describe('progressive enhancement', () => {
  test.use({ javaScriptEnabled: false });
  for (const [index, locale] of locales.entries()) {
    test(`iPhone feature directory reaches each guide by keyboard without scripts in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      for (const key of ['household', 'food', 'library', 'shopping']) {
        await openPage(page, pages.features[index]);
        await expect(page.getByRole('searchbox')).toHaveCount(0);
        const link = page.getByRole('main').locator(`a[href="${pages[key][index]}"]:visible`).first();
        await expect(link).toHaveAccessibleName(/\S/);
        await link.focus();
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(url => url.pathname === pages[key][index]);
        const main = page.getByRole('main');
        const headings = await main.getByRole('heading').evaluateAll(elements => elements.map(h => Number(h.tagName.slice(1))));
        expect(headings[0]).toBe(1);
        expect(headings).toContain(2);
        expect(headings.every((level, i) => i === 0 || level <= headings[i - 1] + 1), key).toBe(true);
      }
    });
    test(`worked example is readable without scripts in ${locale}`, async ({ page }) => {
      await openPage(page, pages.home[index]);
      const demo = page.locator('[data-dinner-demo]');
      await expect(demo.locator('[data-missing]')).toHaveText('2');
      await expect(page.locator('.hp-phone img')).toBeVisible();
      await openPage(page, pages.packs[index]);
      const calculator = page.locator('#pack-calculator');
      await expect(calculator.getByRole('table')).toBeVisible();
      await expect(calculator.locator('form')).toBeHidden();
      await expect(calculator.getByRole('rowheader')).toHaveCount(2);
      await expect(calculator).toContainText(index ? 'MXN' : 'USD');
      await openPage(page, pages.estimate[index]);
      const estimate = page.locator('#trip-estimator');
      await expect(estimate.getByRole('table')).toBeVisible();
      await expect(estimate.locator('form')).toBeHidden();
      await expect(estimate.locator('[data-subtotal]')).toContainText(index ? /58[.,]00/ : /4[.,]90/);
      await openPage(page, pages.meals[index]);
      await expect(page.locator('#weekly-menu details[data-night]')).toHaveCount(7);
      await expect(page.locator('#weekly-groceries')).toBeVisible();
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
