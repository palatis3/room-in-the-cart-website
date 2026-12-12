import { expect, test } from '@playwright/test';
import { openGuideFragment } from './guide-fragment.mjs';

const routes = {
  home: ['/', '/es/'],
  directory: ['/features/', '/es/funciones/'],
  batch: ['/iphone/batch-cooking-planner/', '/es/iphone/plan-de-cocina-por-lotes/'],
  price: ['/iphone/grocery-price-book/', '/es/iphone/historial-de-precios-del-super/'],
  budget: ['/iphone/weekly-grocery-budget/', '/es/iphone/presupuesto-semanal-del-super/'],
  shared: ['/iphone/shared-grocery-list/', '/es/iphone/lista-del-super-compartida/'],
};

for (const [i, locale] of ['en-US', 'es-MX'].entries()) {
  const mx = locale === 'es-MX';

  test(`guide thumbnails and their enlarged native screens use ${locale}`, async ({ page }) => {
    const pickup = mx ? '/es/compra-del-super-incompleta/' : '/grocery-pickup-shortages/';
    for (const [path, selector] of [
      [routes.budget[i], '.period-proof'], [routes.shared[i], '.sl-proof'], [pickup, '.pickup-backup-screen'],
    ]) {
      await page.goto(path);
      const link = page.locator(selector).locator('a[data-zoom]');
      const thumbnail = link.locator('img');
      await thumbnail.scrollIntoViewIfNeeded();
      await thumbnail.evaluate(img => img.decode());
      const sources = await thumbnail.evaluate(img => [
        img.src, img.currentSrc, ...img.srcset.split(',').filter(Boolean).map(item => item.trim().split(/\s+/)[0]),
      ]);
      for (const url of sources) expect(url).toContain('/screens/' + locale + '/');
      await expect(thumbnail).toHaveAttribute('alt', /\S/);
      await expect(link).toHaveAttribute('href', new RegExp('/screens/' + locale + '/'));
      await link.focus();
      await link.press('Enter');
      const viewer = page.getByRole('dialog');
      await expect(viewer).toBeVisible();
      const image = viewer.locator('img');
      await image.evaluate(img => img.decode());
      expect(await image.evaluate(img => img.currentSrc)).toContain('/screens/' + locale + '/');
      await page.keyboard.press('Escape');
      await expect(link).toBeFocused();
    }
  });

  test(`walkthrough examples fit narrow screens with enlarged and spaced text in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const settings = await page.context().newCDPSession(page);
    await settings.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
    for (const key of ['batch', 'price', 'budget', 'shared']) {
      await page.goto(routes[key][i]);
      await expect(page.locator('html')).toHaveCSS('font-size', '32px');
      await page.addStyleTag({ content: `
        * { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; }
        p { margin-bottom: 2em !important; }` });
      await page.locator('main details').evaluateAll(items => items.forEach(item => { item.open = true; }));
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => {
        const root = document.documentElement;
        const issues = [];
        if (root.scrollWidth > root.clientWidth + 1) issues.push(`Page width is ${root.scrollWidth}px`);
        for (const el of document.querySelectorAll('main :is(h1, h2, h3, summary, dd, label)')) {
          if (!el.checkVisibility()) continue;
          const range = new Range();
          range.selectNodeContents(el);
          if ([...range.getClientRects()].some(r => r.width && (r.left < -1 || r.right > root.clientWidth + 1))) {
            issues.push(el.textContent.trim());
          }
        }
        return issues;
      });
      expect(overflow, routes[key][i]).toEqual([]);
      if (key === 'batch') {
        for (const viewport of await page.locator('.bw-table-viewport:visible').all()) {
          if (await viewport.evaluate(el => el.scrollWidth > el.clientWidth + 1)) {
            await expect(viewport).toHaveAccessibleName(/\S/);
            await viewport.focus();
            await page.keyboard.press('ArrowRight');
            await expect.poll(() => viewport.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  test(`home and directory lead to the translated walkthrough and its original section in ${locale}`, async ({ page }) => {
    const sections = { batch: 'portion-calendar', price: 'compare-basket', budget: 'budget-choices', shared: 'picking' };
    await page.setViewportSize({ width: 390, height: 844 });
    for (const start of ['home', 'directory']) {
      for (const key of Object.keys(sections)) {
        await page.goto(routes[start][i]);
        if (start === 'home') {
          const allGuides = page.locator(`.overview-more a[href="${routes.directory[i]}"]`);
          await expect(allGuides).toHaveAccessibleName(mx ? /Todas las funciones de la app/ : /All app features/);
          await allGuides.press('Enter');
          await expect(page).toHaveURL(url => url.pathname === routes.directory[i]);
        }
        const link = page.getByRole('main')
          .locator(`a[href="${routes[key][i]}"], a[href^="${routes[key][i]}#"]`)
          .and(page.locator('a:not([inert] *)')).first();
        if (!await link.isVisible()) {
          const card = link.locator('xpath=ancestor::details[1]');
          const summary = card.locator('summary').first();
          await summary.focus();
          await page.keyboard.press('Enter');
        }
        await expect(link).toHaveAccessibleName(/\S/);
        await link.focus();
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(url => url.pathname === routes[key][i]);
      }
    }
    for (const [key, fragment] of Object.entries(sections)) {
      await page.goto(routes[key][i] + '#' + fragment);
      await page.getByRole('banner').locator('a[hreflang]').click();
      await expect(page).toHaveURL(url => url.pathname === routes[key][1 - i] && url.hash === '#' + fragment);
      await expect(page.locator('#' + fragment)).toBeInViewport();
    }
  });

  test.describe(`worked decisions without JavaScript in ${locale}`, () => {
    test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

    test('changing the Sunday yield protects packed lunches before dinner', async ({ page }) => {
      await openGuideFragment(page, routes.batch[i], 'portion-calendar');
      const example = page.locator('#portion-calendar');
      const radios = example.getByRole('radio');
      const count = (covered, needed) => mx ? `${covered} de ${needed}` : `${covered} of ${needed}`;
      await expect(radios).toHaveCount(3);
      await expect(example.locator('input[value="9"]')).toBeChecked();
      await example.locator('input[value="9"]').focus();
      for (const [yieldCount, dinners, lunches, arrow] of [[9, 1, 2], [1, 0, 1, 'ArrowRight'], [11, 3, 2, 'ArrowRight']]) {
        if (arrow) await page.keyboard.press(arrow);
        const choice = example.locator(`input[value="${yieldCount}"]`);
        await expect(choice).toBeFocused();
        await expect(choice).toBeChecked();
        const intro = example.locator('.bw-table-key');
        await expect(intro).toContainText(mx ? 'hasta dos porciones' : 'up to two bowls');
        await expect(example.locator('.bw-sunday:visible .bw-gap')).toHaveCount(yieldCount === 1 ? 4 : yieldCount === 9 ? 1 : 0);
        if (yieldCount < 11) await expect(example.locator('.bw-sunday:visible .bw-gap').first()).toHaveCSS('text-decoration-line', 'none');
        const tables = example.getByRole('table');
        await expect(tables).toHaveCount(2);
        const tuesday = tables.first().getByRole('row', { name: mx ? /martes/i : /tuesday/i });
        await expect(tuesday.getByRole('cell')).toHaveText([count(dinners, 3), count(lunches, 2)]);
        await expect(tables.last().getByRole('row')).toHaveCount(5);
        await expect(tables.last().getByRole('row', { name: mx ? /sábado/i : /saturday/i }).getByRole('cell')).toHaveText([count(2, 2), '0']);
      }
    });

    test('whole-pack basket quantities change the cheaper store and exclude unmatched yogurt', async ({ page }) => {
      await openGuideFragment(page, routes.price[i], 'compare-basket');
      const basket = page.locator('#compare-basket');
      const choices = basket.getByRole('radio');
      const totals = mx ? [['$52', '$58'], ['$106', '$100']] : [['$6.60', '$8.20'], ['$17.40', '$16.60']];
      for (const [n, amounts] of totals.entries()) {
        const choice = choices.nth(n);
        if (n) {
          await choices.first().focus();
          await page.keyboard.press('ArrowRight');
          await expect(choice).toBeFocused();
        }
        await expect(choice).toBeChecked();
        const answer = basket.locator('#' + await choice.getAttribute('aria-controls'));
        await expect(basket.getByRole('table')).toHaveCount(1);
        await expect(answer.locator('tfoot td')).toHaveText(amounts);
        const name = n === 0 ? (mx ? 'Mercado del Parque' : 'Park Market') : (mx ? 'Súper del Olmo' : 'Elm Market');
        await expect(answer.locator('.pb-verdict strong')).toContainText(name);
        await expect(answer.getByRole('table')).not.toContainText(/yogu[rh]t?/i);
      }
      await expect(basket.locator('.pb-unmatched')).toContainText(mx ? /2 de 3/ : /2 of 3/);
    });

    test('assigning the reserve replaces it once and cancellation restores room in the week', async ({ page }) => {
      await openGuideFragment(page, routes.budget[i], 'budget-choices');
      const amounts = mx ? ['MXN 360', 'MXN 335', 'MXN 640'] : ['USD 30', 'USD 28', 'USD 50'];
      for (const [n, id] of ['as-planned', 'apply', 'release'].entries()) {
        const choice = page.locator('#' + id);
        if (n) {
          await choice.locator('summary').focus();
          await page.keyboard.press('Space');
          await expect(choice.locator('summary')).toBeFocused();
        }
        await expect(page.locator('details[name="budget-outcome"][open]')).toHaveCount(1);
        await expect(choice.locator('.period-result strong')).toBeVisible();
        await expect(choice.locator('.period-result strong')).toHaveText(amounts[n]);
        await expect(page.locator('.period-state:visible .period-balance b')).toHaveText(amounts[n]);
      }
      await page.locator('#over-budget summary').click();
      const warning = page.locator('.period-state:visible .period-balance');
      await expect(warning).toContainText(mx ? 'Por encima del presupuesto' : 'Over the weekly budget');
      await expect(warning.locator('b')).toHaveText(mx ? 'MXN 60' : 'USD 5');
      await expect(page.locator('#partial-budget')).toContainText(mx ? /reembolso pendiente/i : /refund is pending/i);
    });

    test('reviewing a shared request keeps today’s checkout and remaining picks distinct', async ({ page }) => {
      await page.goto(routes.shared[i]);
      const request = page.locator('#request');
      const amounts = mx ? ['$342', '+$49', '$391', '$350'] : ['$37.20', '+$3.49', '$40.69', '$38.00'];
      await expect(request.locator('dl dd')).toHaveText(amounts);
      await expect(request.locator('.sl-over')).toContainText(mx ? '$41' : '$2.69');
      const choices = request.locator('details');
      for (const [n, expected] of [amounts[2], amounts[0]].entries()) {
        const choice = choices.nth(n);
        await choice.locator('summary').focus();
        await page.keyboard.press('Enter');
        await expect(choice.locator('summary')).toBeFocused();
        await expect(choice.locator('p')).toBeVisible();
        await expect(choice.locator('p')).toContainText(expected);
        await expect(choice.locator('p')).toContainText(n
          ? (mx ? /guardado para la próxima compra/i : /saved for next shop/i)
          : (mx ? /agregado al plan/i : /added to the plan/i));
      }
      await expect(page.locator('#picking')).toContainText(mx ? /2 de 3/ : /2 of 3/);
      await page.getByRole('main').locator('a[href="#copy"]').click();
      await expect(page.locator('#copy')).toBeInViewport();
      await expect(page.locator('#copy')).toContainText(mx ? /sin la app/i : /without the app/i);
    });
  });
}
