import { test, expect } from '@playwright/test';

const markets = [
  {lang:'en-US', path:'/tools/pantry-restock-checklist/', target:'Packs I want available', lead:'Count every pack on the shelf, including any saved for a meal.', food:'Pinto beans (cans)'},
  {lang:'es-MX', path:'/es/herramientas/que-falta-en-la-despensa/', target:'Paquetes que quiero tener disponibles', lead:'Cuenta todos los que hay en la alacena, incluso los apartados.', food:'Frijol bayo (latas)'},
];

test.use({viewport:{width:390, height:844}});

for (const market of markets) {
  test('only the edited restock row announces its food, amount or correction in ' + market.lang, async ({page}) => {
    await page.goto(market.path);
    const status = page.locator('[data-restock-status]');
    const card = page.locator('[data-restock-row]').first();
    await expect(card).toBeVisible();
    await expect(status).toHaveText('');
    const localeHint = market.lang === 'es-MX' ? 'se guardan por separado' : 'saved separately';
    await expect(page.locator('[data-restock-storage]')).toContainText(localeHint);
    await card.locator('[name=food]').fill(market.food);
    await card.locator('[name=minimum]').fill('8');
    await expect(card).toHaveAccessibleName(new RegExp(market.food.split(' (')[0]));
    const visibleAnswer = await card.locator('[data-row-answer]').innerText();
    await expect(status).toHaveText(market.food + '. ' + visibleAnswer);
    await expect(page.locator('[data-restock-storage]')).toContainText(localeHint);
    await expect(page.locator('[data-result-buy]').first()).toHaveText('5');
    await card.locator('[name=held]').fill('10');
    const error = await card.locator('[data-row-error]').innerText();
    await expect(status).toHaveText(market.food + '. ' + error);
    await page.reload();
    await expect(card).toBeVisible();
    await expect(status).toHaveText('');
  });

  test(`reserved food and arriving packs keep their meaning after reload in ${market.lang}`, async ({ page }) => {
    await page.goto(market.path);
    const card = page.locator('[data-restock-row]').first();
    const result = page.locator('[data-restock-result]').first();
    await expect(page.locator('.restock-intro')).toContainText(market.lead);
    const firstFood = card.locator('[name=food]');
    await page.locator('[data-restock-start]').focus();
    await page.locator('[data-restock-start]').press('Enter');
    await expect(firstFood).toBeFocused();
    await expect(firstFood).toBeInViewport();
    await expect.poll(() => firstFood.evaluate(input => input.labels[0].getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
    await expect(card.getByLabel(market.target, {exact:true})).toHaveValue('4');
    await expect(result.locator('[data-result-buy]')).toHaveText('1');

    await card.locator('[name=food]').fill(market.food);
    await card.getByLabel(market.target, {exact:true}).fill('6');
    await card.locator('[name=held]').fill('2');
    await expect(result.locator('[data-amount=available]')).toHaveText('1');
    await expect(result.locator('[data-result-buy]')).toHaveText('4');

    // Receiving the one confirmed can changes where it is, not the amount to buy.
    await card.locator('[name=incoming]').fill('0');
    await expect(result.locator('[data-result-buy]')).toHaveText('5');
    await card.locator('[name=shelf]').fill('4');
    await page.reload();
    await expect(card.locator('[name=held]')).toHaveValue('2');
    await expect(card.locator('[name=incoming]')).toHaveValue('0');
    await expect(result.locator('[data-result-name]')).toHaveText(market.food);
    await expect(result.locator('[data-amount=available]')).toHaveText('2');
    await expect(result.locator('[data-result-buy]')).toHaveText('4');
  });
}

test('printing includes reviewed counts only from the active language draft', async ({ page }) => {
  const [english, spanish] = markets;
  await page.goto(spanish.path);
  await page.locator('#restock-1-food').fill(spanish.food);
  await page.goto(english.path);
  await page.locator('#restock-1-food').fill(english.food);
  await page.locator('#restock-1-minimum').fill('7');
  await page.emulateMedia({media:'print'});

  const result = page.locator('[data-restock-result]').first();
  await expect(result.getByText(english.food, {exact:true})).toBeVisible();
  await expect(result.getByText(english.target, {exact:true})).toBeVisible();
  await expect(result.locator('[data-amount=minimum]')).toHaveText('7');
  await expect(result.locator('[data-result-buy]')).toHaveText('4');
  await expect(page.getByText(spanish.food, {exact:true})).toHaveCount(0);
  await expect(page.locator('#restock-counts')).toBeHidden();
  await expect(page.locator('#restock-iphone')).toBeHidden();
  await expect(page.locator('[data-restock-print]')).toBeHidden();
});

test.describe('static restock examples', () => {
  test.use({javaScriptEnabled:false});
  test('both languages show the counts that produced each shopping quantity', async ({ page }) => {
    for (const market of markets) {
      await page.goto(market.path);
      const results = page.locator('[data-restock-result]');
      await expect(results.locator('[data-result-buy]')).toHaveText(['1','0','2']);
      await expect(results.first().getByText(market.target, {exact:true})).toBeVisible();
      await expect(results.first().locator('[data-amount=available]')).toHaveText('2');
      await expect(results.first().locator('[data-amount=incoming]')).toHaveText('1');
      await expect(page.locator('#restock-counts')).toBeHidden();
      const note = page.locator('#restock-results [data-restock-example-note]');
      await expect(note).toBeVisible();
      await expect(note).toContainText(market.lang === 'en-US' ? 'Print this example' : 'Imprime este ejemplo');
    }
  });
});
