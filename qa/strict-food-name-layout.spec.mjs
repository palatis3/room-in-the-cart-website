import {expect, test} from '@playwright/test';

const markets = [
  {path:'/meal-planner/', field:'Ingredient 1', sample:'Example', id:'tomato', name:'Diced tomatoes (14.5 oz can)',
    prefix:'fresh', typed:'Fresh tomatoes'},
  {path:'/es/plan-de-comidas/', field:'Ingrediente 1', sample:'Ejemplo', id:'frijol', name:'Frijoles cocidos y escurridos',
    prefix:'pech', typed:'Pechuga de pollo sin hueso'},
];

async function expectReadable(row, name, width, mustWrap) {
  const face = row.locator('.wm-food-value');
  await expect(face).toHaveText(name);
  const layout = await face.evaluate(el => {
    const rect = el.getBoundingClientRect();
    const range = new Range();
    range.selectNodeContents(el.firstChild);
    const text = [...range.getClientRects()];
    const select = el.previousElementSibling.getBoundingClientRect();
    const input = el.closest('.wm-food').querySelector('input').getBoundingClientRect();
    return {
      allTextFits:text.every(line => line.left >= rect.left && line.right <= rect.right && line.bottom <= rect.bottom),
      lines:text.length, fullTarget:Math.abs(select.width - rect.width) <= 1 && Math.abs(select.height - rect.height) <= 1,
      amountBelow:input.top >= rect.bottom, pageWidth:document.documentElement.scrollWidth,
    };
  });
  expect(layout.allTextFits).toBe(true);
  expect(layout.fullTarget).toBe(true);
  expect(layout.amountBelow).toBe(true);
  expect(layout.pageWidth).toBe(width);
  if (mustWrap) expect(layout.lines).toBeGreaterThan(1);
}
for (const market of markets) {
  for (const [width,percent] of [[360,125],[320,200]]) {
    test('read the whole selected ingredient at ' + width + 'px / ' + percent + '% on ' + market.path, async ({page}) => {
      await page.setViewportSize({width,height:780});
      await page.goto(market.path + '#ingredient-dinners');
      await page.addStyleTag({content:'html { font-size:' + percent + '% !important; }'});
      const row = page.locator('.wm-food').first();
      const select = row.getByRole('combobox');
      await expect(select).toHaveAccessibleName(market.field + ' · ' + market.sample);
      await select.selectOption(market.id);
      await expectReadable(row,market.name,width,width === 320);
      const amount = row.locator('[name=available]');
      await amount.fill('12');
      await expect(amount).toHaveAccessibleName(new RegExp(market.name.replace(/[().]/g,'\\$&')));
      await expectReadable(row,market.name,width,width === 320);
      await page.reload();
      await page.addStyleTag({content:'html { font-size:' + percent + '% !important; }'});
      await expect(select).toHaveValue(market.id);
      await expect(select).toHaveAccessibleName(market.field);
      await expect(amount).toHaveValue('12');
      await expectReadable(row,market.name,width,width === 320);
      await select.focus();
      await page.keyboard.type(market.prefix);
      await expectReadable(row,market.typed,width,false);
      await expect(amount).toHaveValue('');
      await page.keyboard.press('Tab');
      await expect(amount).toBeFocused();
    });
  }
}
