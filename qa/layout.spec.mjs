import { expect, test } from '@playwright/test';

const pairs = [
  ['/', '/es/'],
  ['/guides/grocery-budget/', '/es/guias/presupuesto-del-super/'],
  ['/guides/pantry-to-dinner/', '/es/guias/de-la-despensa-a-la-cena/'],
  ['/guides/receipt-to-pantry/', '/es/guias/del-ticket-a-la-despensa/'],
  ['/contact/', '/es/contacto/'],
  ['/guides/grocery-list-in-store/', '/es/guias/lista-del-super-en-tienda/'],
  ['/guides/pantry-inventory/', '/es/guias/inventario-de-despensa/'],
  ['/guides/save-recipes/', '/es/guias/guardar-recetas/']
];

async function layoutIssues(page) {
  return page.evaluate(viewportWidth => {
    const width = document.documentElement.clientWidth;
    const issues = [];
    if (width !== viewportWidth) issues.push(`Layout viewport ${width} instead of ${viewportWidth}`);
    function checkBounds(element) {
      const rect = element.getBoundingClientRect();
      if (rect.width && (rect.left < -1 || rect.right > width + 1)) {
        issues.push(`${element.tagName}.${element.className} at ${rect.left.toFixed(1)}–${rect.right.toFixed(1)}`);
      }
    }
    if (document.documentElement.scrollWidth > width + 1) {
      issues.push(`Document width ${document.documentElement.scrollWidth} exceeds ${width}`);
    }
    for (const element of document.querySelectorAll(
      '.masthead .brand, .mast-tools a, .mast-tools summary, header nav a, main :is(h1,h2,h3,input,select,button), footer nav'
    )) checkBounds(element);

    for (const heading of document.querySelectorAll('main :is(h1,h2,h3)')) {
      const text = document.createRange();
      text.selectNodeContents(heading);
      for (const rect of text.getClientRects()) {
        if (rect.width && (rect.left < -1 || rect.right > width + 1)) {
          issues.push(`Heading offscreen: ${heading.textContent.trim()}`);
          break;
        }
      }
    }

    // The header can wrap at enlarged sizes. Only simultaneous horizontal and
    // vertical overlap indicates that two groups cover each other's controls.
    const headerGroups = ['.masthead .brand', '.primary-nav', '.mast-tools']
      .map(selector => document.querySelector(selector))
      .filter(element => element?.getClientRects().length);
    for (const [index, first] of headerGroups.entries()) {
      const a = first.getBoundingClientRect();
      for (const second of headerGroups.slice(index + 1)) {
        const b = second.getBoundingClientRect();
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
            Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
          issues.push(`Header groups overlap: ${first.className} and ${second.className}`);
        }
      }
    }
    return issues;
  }, page.viewportSize().width);
}

for (const route of [...pairs.flat(), '/404.html']) {
  test(`page fits at normal and enlarged text sizes: ${route}`, async ({ page }) => {
    for (const [scale, widths] of [
      ['100%', [320, 360, 371, 375, 390, 430, 620, 621, 740, 741, 760, 761, 768, 940, 941, 1024, 1440]],
      ['200%', [320, 375, 390, 430, 768, 1024]]
    ]) {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        await page.evaluate(async value => {
          document.documentElement.style.fontSize = value;
          await document.fonts.ready;
        }, scale);
        expect(await layoutIssues(page), `${route} at ${width}px / ${scale}`).toEqual([]);
      }
    }
  });
}

test('all English and Spanish language controls reach the corresponding page', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const [english, spanish] of pairs) {
    await page.goto(english);
    await page.locator('header a[hreflang="es-MX"]').click();
    await expect(page).toHaveURL(new URL(spanish, page.url()).href);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX');
    await page.locator('header a[hreflang="en-US"]').click();
    await expect(page).toHaveURL(new URL(english, page.url()).href);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
  }
});

test.describe('touch navigation', () => {
  test.use({ hasTouch: true, isMobile: true });

  async function expectFingerTargets(page, selector) {
    const targets = page.locator(selector).filter({ visible: true });
    expect(await targets.count(), selector).toBeGreaterThan(0);
    for (const target of await targets.all()) {
      const bounds = await target.boundingBox();
      const label = await target.getAttribute('aria-label') || await target.textContent();
      expect(bounds.width, `${label} width`).toBeGreaterThanOrEqual(43.5);
      expect(bounds.height, `${label} height`).toBeGreaterThanOrEqual(43.5);
    }
  }

  for (const [home, budget] of [['/', pairs[1][0]], ['/es/', pairs[1][1]]]) {
    test(`menu, tour, calculator and links remain usable: ${home}`, async ({ page }) => {
      for (const [width, height] of [[320, 568], [667, 375], [844, 390]]) {
        await page.setViewportSize({ width, height });
        await page.goto(home);
        await page.evaluate(() => document.fonts.ready);
        expect(await layoutIssues(page), `${home} at ${width}×${height}`).toEqual([]);
        await expectFingerTargets(page, 'header .brand, header .language, footer a, .hero-actions a, .tour-tab, .faqs summary');
        const menu = page.locator('header .mobile-menu');
        if (await menu.isVisible()) {
          await expectFingerTargets(page, 'header summary');
          await menu.locator('summary').tap();
          await expectFingerTargets(page, 'header details[open] nav a');
          await menu.locator('summary').tap();
        }
        const dinner = page.locator('#tab-dinner');
        await dinner.tap();
        const opener = page.getByRole('tabpanel').locator('.screen-link');
        await opener.tap();
        await expectFingerTargets(page, 'dialog[open] button');
        await page.locator('dialog[open] button').tap();
        await expect(opener).toBeFocused();
        await page.goto(budget);
        await expectFingerTargets(page, '.journal-crumb a, .journal-jump, .pack-calculator input, .pack-calculator select, .pack-calculator button');
      }
    });
  }
});

test('a selected tour panel can be shared and switched to the other language', async ({ page }) => {
  await page.goto('/#tour');
  await page.getByRole('tab').first().focus();
  await page.keyboard.press('End');
  await expect(page).toHaveURL(/#scene-receipt$/);
  await page.locator('header .language').click();
  await expect(page).toHaveURL(/\/es\/#scene-receipt$/);
  await expect(page.getByRole('tabpanel')).toHaveAttribute('id', 'scene-receipt');
  await page.reload();
  await expect(page.locator('#tab-receipt')).toHaveAttribute('aria-selected', 'true');
});

test('the pack comparison transfers within the tab and the copied URL starts with the example', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.locator('.hero-actions a[href*="pack-calculator"]').click();
  await page.locator('#pack-need').fill('16');
  await page.locator('#pack-priceA').fill('3.14');
  await page.locator('#pack-unit').selectOption('g');
  await page.getByRole('button', { name: 'Compare packs' }).click();
  await page.locator('header .language').click();
  await expect(page).toHaveURL(/\/es\/guias\/presupuesto-del-super\/#pack-calculator$/);
  await expect(page.locator('#pack-unit')).toHaveValue('g');
  await expect(page.locator('#pack-priceA')).toHaveValue('3.14');
  await expect(page.getByRole('status')).toContainText(/USD\s1\.82/);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const table = page.getByRole('table', { name: 'Paquetes completos para este producto' });
  await expect(table.locator('tbody .pack-cell-label').first()).toBeVisible();
  expect(await table.getByRole('rowheader').allTextContents()).toEqual(['Paquete A', 'Paquete B']);
  expect(await table.getByRole('columnheader').allTextContents()).toEqual(['Paquete', 'Paquetes a comprar', 'Costo (USD)', 'Sobrante']);
  expect(await layoutIssues(page)).toEqual([]);
  const fresh = await context.newPage();
  await fresh.goto(page.url());
  await expect(fresh.locator('#pack-priceA')).toHaveValue('3.20');
  await fresh.close();

  await page.locator('#pack-sizeB').fill('');
  await page.locator('header .language').click();
  await expect(page.locator('#pack-sizeB')).toHaveValue('');
  await expect(page.getByRole('status')).toContainText('Compare again');
  await page.getByRole('button', { name: 'Compare packs' }).click();
  await expect(page.locator('#pack-sizeB')).toBeFocused();
});

for (const [index, lang] of ['en', 'es'].entries()) {
  test('marketing links reach the selected help heading and return in ' + lang, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('https://help.roominthecart.com/support*', route =>
      route.fulfill({ path: 'help-site/public/support/index.html', contentType: 'text/html' }));
    for (const [origin, task] of [[pairs[0][index], 'offline'], [pairs[3][index], 'receipt-draft']]) {
      await page.goto(origin);
      if (task === 'offline') {
        await page.locator('#faq-offline summary').click();
        await expect(page).toHaveURL(/#faq-offline$/);
      }
      const source = page.url();
      await page.locator(`a[href$="#${task}-${lang}"]`).click();
      const heading = page.locator('#' + task + '-' + lang);
      await expect(heading).toBeInViewport();
      if (task === 'receipt-draft') {
        await expect(heading.locator('..')).toContainText(lang === 'en' ? 'History → Receipts and drafts' : 'Historial → Recibos y borradores');
      }
      expect(await heading.evaluate(element => element.getBoundingClientRect().top)).toBeLessThan(100);
      await page.goBack();
      await expect(page).toHaveURL(source);
      if (task === 'offline') {
        await expect(page.locator('#faq-offline')).toHaveAttribute('open', '');
        await page.locator('header .language').click();
        await expect(page.locator('#faq-offline')).toHaveAttribute('open', '');
      }
    }
  });
}

for (const [index, language] of ['en', 'es'].entries()) {
  test(`receipt example opens in place and restores its guide reader in ${language}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(pairs[3][index]);
    const opener = page.locator('.journal-screen a');
    const fallback = await opener.getAttribute('href');
    expect(fallback).toMatch(/-760\.webp$/);
    await opener.focus();
    await page.keyboard.press('Enter');
    const viewer = page.getByRole('dialog', {name: /Example app screen|Ejemplo de la app/});
    await expect(viewer).toBeVisible();
    await expect(viewer.locator('img')).toHaveAttribute('src', new URL(fallback, page.url()).href);
    const close = viewer.getByRole('button', {name: /Close screenshot|Cerrar captura/});
    await expect(close).toBeFocused();
    await expect(close).toHaveText(language === 'en' ? 'Close' : 'Cerrar');
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
    await page.keyboard.press('Enter');
    await close.click();
    await expect(opener).toBeFocused();
    expect(new URL(page.url()).pathname).toBe(pairs[3][index]);
  });
}

for (const [index, language] of ['en', 'es'].entries()) {
  test(`currency changes clear both prices and preserve quantities in ${language}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(pairs[1][index] + '#pack-calculator');
    const calc = page.locator('#pack-calculator');
    const currency = calc.locator('#pack-currency');
    const result = calc.getByRole('status');
    await expect(currency).toHaveValue('USD');
    await calc.locator('#pack-need').fill('16');
    await calc.locator('#pack-unit').selectOption('g');
    await currency.selectOption('MXN');
    await expect(calc.locator('#pack-priceA')).toHaveValue('');
    await expect(calc.locator('#pack-priceB')).toHaveValue('');
    await expect(calc.locator('table')).toBeHidden();
    await expect(result).toContainText('MXN');
    await expect(calc.locator('label[for="pack-priceA"]')).toContainText('MXN');
    await page.locator('header .language').click();
    await expect(currency).toHaveValue('MXN');
    await expect(result).toContainText('MXN');
    await expect(calc.locator('table')).toBeHidden();
    await expect(calc.locator('#pack-need')).toHaveValue('16');
    await expect(calc.locator('#pack-unit')).toHaveValue('g');
    await calc.locator('#pack-priceA').fill('19.75');
    await calc.getByRole('button').click();
    await expect(calc.locator('#pack-priceB')).toBeFocused();
    await calc.locator('#pack-priceB').fill('14.00');
    await calc.getByRole('button').click();
    await expect(result).toContainText(/MXN\s2\.50/);
    await expect(calc.locator('tr[data-offer="A"]')).toContainText(/MXN\s39\.50/);
    await expect(calc.locator('tr[data-offer="B"]')).toContainText(/MXN\s42\.00/);
    await page.locator('header .language').click();
    await expect(result).toContainText(/MXN\s2\.50/);
    await expect(calc.locator('#pack-priceA')).toHaveValue('19.75');
    await expect(calc.getByRole('columnheader', {name: /MXN/})).toBeVisible();
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(await layoutIssues(page)).toEqual([]);
    await currency.selectOption('USD');
    await expect(calc.locator('#pack-priceA')).toHaveValue('');
    await expect(calc.locator('#pack-priceB')).toHaveValue('');
    await expect(calc.locator('table')).toBeHidden();
    await expect(result).toContainText('USD');
  });
}

test('drafts from the USD-only calculator stay in USD and unknown currencies are discarded', async ({ page }) => {
  const path = pairs[1][1];
  await page.goto(path);
  const openTransfer = async currency => {
    await page.evaluate(({ path, currency }) => {
      sessionStorage.setItem('pack-calculator-language', JSON.stringify({
        destination: path, currency, unit: 'g', pending: false,
        values: { need: '2', sizeA: '1', priceA: '12.30', sizeB: '2', priceB: '19.90' }
      }));
    }, { path, currency });
    await page.goto('/');
    await page.goto(path + '#pack-calculator');
  };
  await openTransfer(undefined);
  const calc = page.locator('#pack-calculator');
  await expect(calc.locator('#pack-currency')).toHaveValue('USD');
  await expect(calc.locator('#pack-priceA')).toHaveValue('12.30');
  await expect(calc.getByRole('status')).toContainText(/USD\s4\.70/);
  await openTransfer('unrecognized');
  await expect(calc.locator('#pack-currency')).toHaveValue('USD');
  await expect(calc.locator('#pack-priceA')).toHaveValue('3.20');
  await expect(calc.locator('#pack-need')).toHaveValue('12');
});
