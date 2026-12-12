import {expect, test} from '@playwright/test';

for (const [language,features] of [['en','/features/'],['es','/es/funciones/']]) {
  const mx = language === 'es';
  async function ask(page, query, fragment) {
    await page.goto(features);
    const input = page.getByRole('searchbox');
    await input.fill(query);
    await input.press('Enter');
    const result = page.locator('[data-matches]');
    await expect(result).toBeFocused();
    await expect(result).toBeInViewport();
    await result.press('Enter');
    await expect(page).toHaveURL(url => url.hash === '#' + fragment && url.pathname.startsWith('/es/') === mx);
    const target = page.locator('#'+fragment);
    await expect(target).toBeInViewport();
    await expect.poll(() => target.evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.top - Math.max(0,document.querySelector('.site-header').getBoundingClientRect().bottom);
    })).toBeGreaterThanOrEqual(-2);
    return target;
  }

  test(language + ' · print the freezer, then find a shopping list without losing the location', async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    const freezer = await ask(page,mx ? 'inventario del congelador' : 'freezer inventory sheet','freezer-sheet');
    await expect(freezer.locator('select')).toHaveValue('freezer');
    await expect(page.locator('[data-print-guide]')).toHaveText(mx ? 'Imprimir este lugar' : 'Print this location');
    await expect(page.locator('#followup-title + div')).toContainText(mx ? 'Imprimir este lugar' : 'Print this location');
    await page.goBack();
    await expect(page.locator('#fl-search-input')).toHaveValue(mx ? 'inventario del congelador' : 'freezer inventory sheet');
    const list = await ask(page,mx ? 'lista del mandado' : 'shopping list for two adults','worksheet');
    await expect(list.locator('#fg-grocery-name')).toBeVisible();
    await expect(page.locator('[data-quick-pending]')).toHaveAccessibleName(mx ? 'Imprimir pendientes' : 'Print what’s left');
  });

  test(language + ' · a spending question shows the weekly balance before Saturday’s choices', async ({page, browserName}) => {
    await page.setViewportSize({width:320,height:568});
    const section = await ask(page, mx ? 'gastos de comida por semana' : 'how to keep track of grocery spending', 'budget-choices');
    const week = section.locator('.period-sheet h2');
    await expect(week).toBeFocused();
    await expect(week).toHaveCSS('outline-style','none');
    await expect(week).toHaveCSS('box-shadow','none');
    await expect(section.locator('.guide-offer strong')).toBeInViewport({ratio:1});
    const total = section.locator('.period-state:visible .period-balance');
    await expect(total.locator('b')).toHaveText(mx ? 'MXN 360':'USD 30');
    await expect(total.locator('b')).toBeInViewport({ratio:1});
    const pear = await page.locator('.floating-top').boundingBox();
    for (const part of ['span','b']) {
      const text = await total.locator(part).boundingBox();
      const header = await page.locator('.site-header').boundingBox();
      expect(text.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
      expect(text.y).toBeGreaterThan(pear.y + pear.height);
      expect(text.y + text.height).toBeLessThanOrEqual(568);
    }
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    const next = section.locator('.period-jumps a').first();
    await expect(next).toBeFocused();
    await expect(next).toHaveCSS('outline-style', 'solid');
    await expect(next).toBeInViewport();
  });

  test(language + ' · a bulk-buying question opens the answer, rather than the generic tool example', async ({page}) => {
    await page.setViewportSize({width:320,height:650});
    const volume = await ask(page,mx ? '¿Cómo calcular el precio por litro?' : 'how to calculate price per 100g','measure-price');
    await expect(volume.locator('p')).toBeVisible();
    await expect(volume).toContainText(mx ? '32 pesos' : '50¢ per 100 g');
    const eggs = await ask(page,mx ? '¿Conviene comprar el paquete grande?' : 'Is buying in bulk cheaper?', 'buy-bigger');
    await expect(eggs.locator('p')).toBeVisible();
    await expect(eggs).toContainText(mx ? '16 pesos' : '$1.20');
  });

  test(language + ' · a household budget and a cost per weight open the right explanations', async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    const budget = await ask(page,mx ? 'Cuánto gastar en despensa para dos personas' :
      'How much should I spend on groceries for two?', 'budget-for-two');
    await expect(budget.locator('p').first()).toBeVisible();
    await expect(budget).toContainText(mx ? 'dos personas' : 'two-person household');
    const rate = await ask(page,mx ? 'cuánto cuesta el gramo' : 'compare price per pound','pack-rate');
    await expect(rate.locator('p')).toBeVisible();
    await expect(rate).toContainText(mx ? '7 centavos por gramo' : 'USD 4.80 per pound');
  });

  test(language + ' · separate a worked meal prep list from the editable weekly planner', async ({page}) => {
    await page.setViewportSize({width:375,height:812});
    const batch = await ask(page,mx ? 'comida para toda la semana' : 'meal prep shopping list','prep-shopping');
    await expect(batch).toContainText('260 g');
    await expect(batch).toContainText('240 g');
    await expect(batch.locator('a[href$="#worksheet"]')).toHaveCount(1);
    const two = await ask(page, mx ? 'meal prep para dos' : 'meal prep for two','prep-two');
    await expect(two.locator('p')).toBeVisible();
    await expect(two).toContainText('160 g');
    await ask(page,mx ? 'menú semanal para dos personas' : 'meal planning for two adults','weekly-menu');
    await expect(page.locator('#weekly-menu')).toBeVisible();
    const receipt = await ask(page,'grocery receipt to shopping list','receipt-list');
    await expect(receipt.locator('p')).toContainText(mx ? 'cuatro' : 'four');
  });
}
