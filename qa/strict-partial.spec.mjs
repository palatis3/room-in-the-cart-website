import {expect, test} from '@playwright/test';

const key = 'roominthecart:worksheet:v1:list';
const markets = [
  {path:'/grocery-list/', pageLang:'en-US', browserLang:'es-MX', cans:'cans', range:'Enter a whole number from 0 to 2 cans.', precision:'Enter an amount from 0 to 0.5 kg using up to 6 decimal places.'},
  {path:'/es/lista-del-super/', pageLang:'es-MX', browserLang:'en-US', cans:'latas', range:'Anota una cantidad entera entre 0 y 2 latas.', precision:'Anota una cantidad entre 0 y 0.5 kg, con un máximo de 6 decimales.'},
];

for (const market of markets) {
  test.describe(market.pageLang, () => {
    test.use({locale:market.browserLang});

    test('explains a failed partial pickup in the page language without changing the cart', async ({page}) => {
      await page.addInitScript(({key, cans}) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({sampleOnly:false, rows:[
          {id:'beans', values:['Beans', '2 ' + cans, '']}, {id:'rice', values:['Rice', '½ kg', '']},
        ]}));
      }, {key, cans:market.cans});
      await page.goto(market.path + '#store-mode');
      expect(await page.evaluate(() => navigator.language)).toBe(market.browserLang);
      await expect(page.locator('html')).toHaveAttribute('lang', market.pageLang);
      const toggle = page.locator('[data-partial-for=beans]');
      const rice = page.locator('[data-store-id=rice]');
      const form = page.locator('[data-pick-editor]');
      const amount = form.getByRole('spinbutton');
      const alert = form.getByRole('alert');
      const save = form.locator('[type=submit]');
      const undo = page.locator('[data-store-undo]');
      const stored = () => page.evaluate(key => localStorage.getItem(key), key);
      await rice.check();
      const before = await stored();
      await toggle.click();
      for (const invalid of ['3', '0.5', '-1', '']) {
        await amount.fill(invalid);
        await save.click();
        await expect(alert).toHaveText(market.range);
        await expect(amount).toHaveAccessibleDescription(market.range);
        await expect(amount).toHaveAttribute('aria-invalid', 'true');
        await expect(amount).toBeFocused();
        await expect(amount).toHaveValue(invalid);
        expect(await stored()).toBe(before);
      }
      await amount.fill('1');
      await expect(alert).toBeEmpty();
      await expect(amount).not.toHaveAttribute('aria-invalid', 'true');
      expect(await stored()).toBe(before);
      await amount.press('Enter');
      await expect(form).toHaveCount(0);
      expect(JSON.parse(await stored()).rows[0].partial.amount).toBe(1);
      await toggle.click();
      await amount.fill('3');
      await save.click();
      await form.locator('[data-pick-cancel]').click();
      await expect(toggle).toBeFocused();
      await toggle.click();
      await expect(alert).toBeEmpty();
      await expect(amount).toHaveValue('1');
      await amount.fill('3');
      await save.click();
      await undo.click();
      await expect(form).toHaveCount(0);
      expect(JSON.parse(await stored()).rows[0].partial).toBeUndefined();
      await expect(rice).toBeChecked();

      await page.locator('[data-partial-for=rice]').click();
      await amount.fill('0.1234567');
      await save.click();
      await expect(amount).toHaveAccessibleDescription(market.precision);
      await expect(amount).toBeFocused();
      await amount.fill('0.125');
      await expect(alert).toBeEmpty();
      await save.click();
      expect(JSON.parse(await stored()).rows[1].partial.amount).toBe(0.125);
    });
  });
}
