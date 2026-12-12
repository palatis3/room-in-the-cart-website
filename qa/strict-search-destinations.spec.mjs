import { test, expect } from '@playwright/test';
import { useLocalHelp } from './help-host.mjs';

for (const lang of ['en','es']) {
  const es = lang === 'es';
  const features = es ? '/es/funciones/' : '/features/';
  const help = 'https://help.roominthecart.com/support?lang=' + lang;
  const privacy = 'https://help.roominthecart.com/privacy?lang=' + lang;
  test(lang + ' · separate app pricing from grocery pricing without hiding other tasks', async ({page}) => {
    await page.setViewportSize({width:360,height:780});
    await page.goto(features);
    const input = page.getByRole('searchbox');
    const result = page.locator('[data-matches]');
    const advice = page.locator('[data-plan-answer]');
    const count = page.locator('.fl-count');
    await input.fill(es ? 'precio de la suscripción':'subscription price');
    await expect(advice).toBeVisible();
    // The same field can be revisited from lower down on the page.
    await input.evaluate(el => el.scrollIntoView({block:'start',behavior:'instant'}));
    await input.press('Enter');
    await expect(advice.locator('b')).toHaveText(es ? 'USD 49.99 al año' : 'USD 49.99 a year');
    await expect(advice).toContainText(es ? 'solo está disponible en EE. UU.' : 'only in the U.S.');
    await expect(advice).toContainText(es ? 'dos lugares' : 'two planning spots');
    await expect(advice).toBeInViewport({ratio:1});
    const header = await page.locator('.site-header').boundingBox();
    expect((await advice.boundingBox()).y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    await expect(result).toBeInViewport({ratio:1});
    await expect(result).toHaveAttribute('href',/#compare-plans$/);
    for (const [question,region] of [
      [es ? 'comparar precios por kilo':'compare prices per pound',es ? '/comparar-paquetes/' : '/pack-calculator/'],
      [es ? 'comparar precios de dos tiendas':'compare prices at two stores',es ? '/conviene-ir-a-otra-tienda/' : '/second-store-trip-calculator/'],
      [es ? 'precios de mi lista' : 'price my grocery list','#trip-estimator'],
    ]) {
      await input.fill(question);
      await expect(advice).toBeHidden();
      expect((await result.getAttribute('href')).endsWith(region)).toBe(true);
    }
    await input.fill(es ? 'compartir lista':'share my list');
    await expect(count).toContainText('4');
    for (const topic of await page.locator('.fl-location:visible').all()) {
      await expect(topic).toBeVisible();
      expect(await topic.innerText()).not.toMatch(/\d+ (tasks|tareas)|^\d+ \//);
    }
    await input.fill(es ? 'enfrijoladas':'quesadillas');
    await expect(count).toContainText(es ? '1 resultado':'1 result');
    await expect(result).toBeVisible();
    await expect(page.locator('.fl-other')).toBeHidden();
    await input.press('Enter');
    await expect(result).toBeFocused();
    await result.press('Enter');
    await expect(page).toHaveURL(es ? /#enfrijoladas$/ : /#black-bean-quesadillas$/);
    await page.goBack();
    await expect(input).toHaveValue(es ? 'enfrijoladas':'quesadillas');
    await page.locator('[data-clear]').click();
    await expect(page.locator('.fl-feature:visible')).toHaveCount(100);
    await expect(page.locator('.fl-directory li:visible')).toHaveCount(20);
    await expect(page.locator('.fl-location').first()).toContainText(es ? 'tareas' : 'tasks');
  });

  test(lang + ' · a missing or moving list offers distinct browser and iPhone help', async ({page}) => {
    await useLocalHelp(page);
    await page.setViewportSize({width:360,height:780});
    await page.goto(features);
    const input = page.getByRole('searchbox');
    const browser = page.locator('[data-matches]');
    const phone = page.locator('[data-iphone-match]');
    const question = es ? 'mover mi lista a otro celular' : 'move my shopping list to another phone';
    const original = await page.locator('#task-list').getAttribute('href');
    for (const q of es ? ['no encuentro mi lista','mover mi lista','se borró mi lista',question] :
      ['I can’t find my list','move my list','my list disappeared',question]) {
      await input.fill(q);
      await input.press('Enter');
      await expect(browser).toBeFocused();
      await expect(browser).toHaveAttribute('href',help + '#browser-' + lang);
      await expect(phone).toHaveAttribute('href',help + '#recovery-' + lang);
      await expect(browser).toContainText(es ? 'navegador' : 'browser');
      await expect(phone).toContainText('iPhone');
    }
    await phone.click();
    const answer = page.locator('#recovery-'+lang+' .answer-copy');
    await expect(answer.locator('> :first-child')).toContainText(es ? 'pasar los registros' : 'move selected shopping records');
    await page.goBack();
    await expect(input).toHaveValue(question);
    await browser.click();
    await expect(page.locator('#browser-'+lang+' .answer-copy')).toContainText(es ? 'mismo navegador' : 'same browser');
    await page.goBack();
    await input.fill(es ? 'imprimir' : 'print');
    await expect(browser).toHaveAttribute('href',/#worksheet$/);
    await page.locator('[data-clear]').click();
    await expect(page.locator('#task-list')).toHaveAttribute('href',original);
    await expect(phone).toBeHidden();
  });

  test(lang + ' · the privacy answer separates sharing, receipt details and duplicate detection', async ({page}) => {
    await useLocalHelp(page);
    await page.goto(privacy + '#household-' + lang);
    const paragraphs = page.locator('article:visible #household-'+lang+' ~ p');
    await expect(paragraphs.first()).toContainText(es ? 'listas privadas' : 'private lists');
    await expect(paragraphs.nth(1)).toContainText(es ? 'función' : 'role');
    await expect(paragraphs.nth(2)).toContainText(es ? 'acceso a la despensa' : 'pantry access');
    await expect(paragraphs.nth(3)).toContainText(es ? 'duplicados' : 'duplicate');
    const phone = page.locator('article:visible a[href^="tel:"]');
    for (const width of [320,360,1280]) {
      await page.setViewportSize({width,height:800});
      await page.evaluate(() => document.fonts.ready);
      const lines = await phone.evaluate(a => {
        const range = document.createRange();
        range.selectNodeContents(a);
        return new Set([...range.getClientRects()].map(r => Math.round(r.y))).size;
      });
      expect(lines).toBe(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
}
