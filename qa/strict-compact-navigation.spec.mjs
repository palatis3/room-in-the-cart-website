import {expect, test} from '@playwright/test';
import {useLocalHelp} from './help-host.mjs';

for (const [lang, planner, recipes, scaler] of [
  ['en','/meal-planner/','/recipes/','/tools/recipe-scaler/'],
  ['es','/es/plan-de-comidas/','/es/recetas/','/es/herramientas/calculadora-de-porciones/'],
]) {
  test(lang + ' · the floating return fits between controls on both sites, including after rotation', async ({page}) => {
    await useLocalHelp(page);
    for (const url of [planner, 'https://help.roominthecart.com/support?lang=' + lang + '#' + lang,
      'https://help.roominthecart.com/privacy?lang=' + lang + '#' + lang]) {
      await page.goto(url);
      await page.evaluate(() => document.fonts.ready);
      const pear = page.locator('.floating-top:visible');
      for (const width of [320, 360, 369, 375, 393, 401, 420, 768, 390]) {
        await page.setViewportSize({width,height:740});
        await page.evaluate(() => window.scrollTo({top:1000,behavior:'instant'}));
        await expect(pear).toBeVisible();
        await expect.poll(() => pear.evaluate(link => {
          const header = document.querySelector('.site-header');
          const row = [...header.querySelectorAll('.header-row')].find(el => el.offsetWidth);
          const b = row.querySelector('.brand').getBoundingClientRect();
          const l = row.querySelector('.list-shortcut').getBoundingClientRect();
          const r = link.getBoundingClientRect();
          const points = [r.left+2,r.left+r.width/2,r.right-2];
          const clear = points.every(x => link.contains(document.elementFromPoint(x,r.top+r.height/2)));
          if (r.width < 44 || r.height < 44 || !clear) return 'blocked';
          if (innerWidth > 420) return r.x <= 16 && r.bottom > innerHeight-30 ? 'ok':'gutter';
          if (b.right >= r.left || l.left <= r.right || Math.abs(r.top-l.top)>1) return 'overlap';
          if (header.offsetHeight>68) return 'new row';
          return 'ok';
        }), {message:url+' at '+width}).toBe('ok');
      }
    }
  });

  test(lang + ' · the header keeps its height without web fonts and leaves room for the pear', async ({page}) => {
    await useLocalHelp(page);
    await page.route('**/*.woff2', r => r.abort());
    for (const path of [planner, 'https://help.roominthecart.com/support?lang=' + lang + '#' + lang]) {
      await page.setViewportSize({width:390,height:780});
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [369, 375, 390, 400]) {
        await page.setViewportSize({width,height:780});
        await page.evaluate(() => window.scrollTo({top:1100,behavior:'instant'}));
        const header = page.getByRole('banner');
        await expect.poll(async () => Math.round((await header.boundingBox()).height)).toBe(65);
        await expect(page.locator('.floating-top:visible')).toHaveAttribute('data-pear-slot','');
        const title = header.locator('.brand:visible span');
        expect(await title.evaluate(el => Math.round(el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight)))).toBe(2);
      }
    }
  });

  test(lang + ' · tapping the very left of Add a food adds a row, never a jump to the top', async ({page}) => {
    await page.setViewportSize({width:393,height:852});
    await page.goto(planner+'#ingredient-dinners');
    await page.locator('[data-personal-ingredients]').click();
    await page.evaluate(() => document.fonts.ready);
    const rows = page.locator('.wm-food input');
    const add = page.locator('[data-add-food]');
    await rows.first().fill('4');
    await add.click();
    await add.click();
    await expect(rows).toHaveCount(3);
    // This is where the old pear stole the tap, including when its center was clear.
    await add.evaluate(el => scrollBy({top:el.getBoundingClientRect().bottom-innerHeight+28,behavior:'instant'}));
    await expect(page.locator('.floating-top:visible')).toBeInViewport({ratio:1});
    const r = await add.boundingBox();
    const x = r.x + 10, y = r.y + r.height * .6;
    expect(await add.evaluate((el,[x,y]) => el.contains(document.elementFromPoint(x,y)), [x,y])).toBe(true);
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
    await expect(rows).toHaveCount(4);
    await expect(rows.first()).toHaveValue('4');
  });

  test(lang + ' · a recipe or scaler deep link does not frame the entire page as a control', async ({page}) => {
    for (const [path, id] of [[recipes,'recipe-card'],[scaler,'card-servings']]) {
      await page.goto(path+'#'+id);
      const card = page.locator('#'+id);
      await expect(card).toBeVisible();
      await page.keyboard.press('Tab');
      await card.focus();
      await expect(card).toBeFocused();
      await expect(card).toHaveCSS('outline-style','none');
      await expect(card).toHaveCSS('box-shadow','none');
      await page.keyboard.press('Tab');
      await expect(page.locator(':focus-visible')).toHaveCount(1);
      await expect(page.locator(':focus-visible')).toHaveCSS('outline-style','solid');
    }
  });
}

for (const [lang, pages] of [
  ['en', [
    ['/features/',320,'.fl-feature summary h3',['preferences','substitutions','appearance']],
    ['/iphone/weekly-grocery-budget/',1280,'.guide-access dd',['Household','permission','purchases']],
    ['/household/',1280,'.hh-peppers dt',['Peppers']],
    ['/meal-planner/',1280,'.wm-day',['Wednesday']],
    ['/tools/grocery-cost-estimator/',1280,'.te-row-fields label',['Quantity']],
  ]],
  ['es', [
    ['/es/funciones/',320,'.fl-feature summary h3',['ingredientes','sustituciones']],
    ['/es/iphone/presupuesto-semanal-del-super/',1280,'.guide-access dd',['Planificar','presupuesto']],
    ['/es/plan-hogar/',1280,'.hh-peppers dt',['Pimientos']],
    ['/es/plan-de-comidas/',1280,'.wm-day',['Miércoles']],
    ['/es/herramientas/calcular-gasto-del-super/',1280,'.te-row-fields label',['Cantidad']],
  ]],
]) {
  test(lang + ' · enlarged feature, plan and day labels keep whole words at 200% text size', async ({page}) => {
    for (const [url, width, selector, words] of pages) {
      await page.setViewportSize({width,height:800});
      await page.goto(url);
      await page.evaluate(() => {document.documentElement.style.fontSize='200%'});
      await page.evaluate(() => document.fonts.ready);
      const labels = page.locator(selector);
      await expect(labels.first()).toBeVisible();
      const check = await labels.evaluateAll((entries,words) => {
        const seen = new Set(), split = new Set(), range = document.createRange();
        for (const entry of entries) {
          const walker = document.createTreeWalker(entry,NodeFilter.SHOW_TEXT);
          for (let t=walker.nextNode(); t; t=walker.nextNode()) {
            for (const word of words) {
              const i = t.data.indexOf(word);
              if (i < 0) continue;
              range.setStart(t,i);
              range.setEnd(t,i+word.length);
              const lines = [...range.getClientRects()].filter(rect => rect.width > 0);
              if (lines.length) seen.add(word);
              if (lines.some(line=>Math.abs(line.top-lines[0].top)>line.height/2)) split.add(word);
            }
          }
        }
        return {missing:words.filter(word=>!seen.has(word)),split:[...split],
          overflow: Math.max(0,document.documentElement.scrollWidth - innerWidth)};
      },words);
      expect.soft(check,url).toEqual({missing:[],split:[],overflow:0});
    }
  });
}
