import {expect,test} from '@playwright/test';
import {useLocalHelp} from './help-host.mjs';

for (const locale of ['en','es']) {
  const mx = locale === 'es';
  const site = mx ? '/es/funciones/' : '/features/';
  const support = 'https://help.roominthecart.com/support?lang=' + locale + '#' + locale;
  const tasks = [
    ['household','#compare-plans','How much does the app cost?','¿Cuánto cuesta usar la app?'],
    ['estimate-list','#trip-estimator','How much will my shopping list cost?','¿Cuánto cuesta mi lista del súper?'],
    ['two-stores',mx?'/comparar-paquetes/':'/pack-calculator/','which size should I buy','¿Cómo decido qué tamaño comprar?'],
    ['two-stores',mx?'/conviene-ir-a-otra-tienda/':'/second-store-trip-calculator/','prices at two supermarkets','precios en dos supermercados'],
    ['past-price','#pb-paid','What did I pay last time?','¿Cuánto pagué la última vez?'],
    ['short-order','#unpack-order','Some groceries weren’t delivered','No llegaron todos mis productos'],
    ['short-order','#unpack-order','missing items in my order','me faltan productos de mi pedido'],
    ['browser','#browser-'+locale,'my grocery list is missing in Safari','No aparece mi lista en Safari'],
    ['browser','#browser-'+locale,'transfer my list between browsers','transferir mi lista de un navegador a otro'],
    ['trip-priority','#trip-priority','Can you remind me about bread before I leave the store?', 'Que no se me olvide el pan antes de salir del súper'],
    ['share-list','#send-list-copy','If I share my list can they see my pantry?', '¿Si comparto mi lista pueden ver mi despensa?'],
    ['estimate-list','#trip-estimator','Will my groceries stay within budget?', '¿Me alcanza para la lista del súper?'],
    ['recovery','#receipt-interruption','Look up an old grocery receipt','Quiero ver el ticket del mes pasado'],
    ['receipt-fee','#example','Can I put a delivery fee on a receipt?', '¿Cómo dejo el cargo de envío solo en mi ticket?'],
    ['dinner-ideas','#ingredient-dinners','I have beans. What can we cook for dinner?', 'Tengo frijoles. ¿Qué podemos hacer de cenar?'],
    ['scale-recipe','#card-servings','Adjust my recipe for more people','¿Cómo cambio las porciones de mi receta?'],
    ['household-invite','#compare-plans','Invited to a household from Mexico. Who pays?', 'Me invitaron a Hogar desde México, ¿necesito pagar?'],
    ['share-list','#web-copy','Can I send my list for free?','¿Puedo mandar mi lista sin pagar?'],
    ['household','#compare-plans','Is it free?', '¿Es gratis?'],
    ['household','#compare-plans','How much is Household per year?', '¿Cuánto vale el plan?'],
    ['share-list','#web-copy','How much to share a list?', '¿Cuánto cuesta compartir una lista?'],
    ['past-price','#pb-paid','How much did I pay for eggs?', '¿Cuánto pagué por los huevos?'],
    ['share-list','#web-copy','Does it cost money to share my list?', '¿Cuánto cuesta compartir mi lista con mi pareja?'],
    ['recovery','#receipt-interruption','How much was my last shopping list?', '¿Cuánto me costó la última lista del súper?'],
    ['share-list','#web-copy','How much does sharing my list cost?', '¿Tiene costo compartir mi lista?'],
    ['estimate-list','#trip-estimator','How much does our shared grocery list cost?', '¿Cuánto cuesta mi lista compartida?'],
    ['recovery','#receipt-interruption','How much was my last grocery bill?', '¿Cuánto me costó la última compra?'],
    ['estimate-list','#trip-estimator','How much will I spend on my next grocery trip?', '¿Cuánto gastaré en la próxima compra?'],
    ['past-price','#pb-paid','How much did milk cost on my last grocery bill?', '¿Cuánto me costó la leche en mi última compra?'],
  ];

  test('questions lead to the right grocery, order or subscription action · ' + locale,async ({page}) => {
    await useLocalHelp(page);
    await page.setViewportSize({width:360,height:780});
    await page.goto(site);
    const field = page.getByRole('searchbox');
    const result = page.locator('[data-matches]');
    for (const [,href,en,es] of tasks) {
      const query = mx ? es : en;
      await field.fill(query);
      await field.press('Enter');
      if (href === '#trip-priority' || href === '#send-list-copy') {
        await expect(page.locator(href+' summary'),query).toBeFocused();
        await expect(page.locator(href+' summary')).toBeInViewport();
        if (href === '#send-list-copy') {
          await expect(page.locator(href)).toContainText(mx ? 'despensa sigue privada' : 'pantry stays private');
          await expect(result).toContainText(mx ? 'despensa sigue privada' : 'keeps your pantry private');
        }
        continue;
      }
      await expect(result,query).toBeFocused();
      expect((await result.getAttribute('href')).endsWith(href),query).toBe(true);
      await expect(result).toBeInViewport();
      expect(new URL(page.url()).search).toBe('');
    }
    await page.goto(support);
    const article = page.locator('article:visible');
    const matches = article.locator('.answers > section:visible');
    for (const [index,[key,,en,es]] of tasks.entries()) {
      const query = mx ? es : en;
      await field.fill(query);
      await expect(matches,query).toHaveCount(1);
      await expect(matches).toHaveId(key+'-'+locale);
      const summary = matches.locator('summary').first();
      if (index%2 === 0) await field.press('Enter');
      else if (!await matches.locator('details').first().evaluate(d => d.open)) await summary.click();
      await expect(matches.locator('details').first()).toHaveAttribute('open','');
      await expect(matches.locator('.answer-copy > :first-child')).toBeInViewport();
      if (key === 'recovery') await expect(matches.locator('.answer-copy > :first-child')).toHaveClass(/receipt-first/);
      if (key === 'share-list' && tasks[index][1] === '#send-list-copy') {
        await expect(matches.locator('.answer-copy > :first-child')).toContainText(mx ? 'despensa sigue privada' : 'access to your pantry');
      }
      if (key === 'browser') {
        const content = matches.locator('.answer-copy > p');
        await expect(content.nth(1).locator('a')).toHaveAttribute('href',/#worksheet$/);
        await expect(content.nth(2).locator('a')).toHaveAttribute('href','#recovery-'+locale);
      }
      if (key === 'two-stores') {
        expect(await matches.locator('.answer-copy > :first-child').evaluate(node => node.hasAttribute('data-unit-choice'))).toBe(index===2);
      }
    }
  });

  test('a list on a new device stays separate from a purchase or a missing email · ' + locale, async ({page}) => {
    await useLocalHelp(page);
    await page.setViewportSize({width:320,height:640});
    const field = page.getByRole('searchbox');
    // The shopper may have used the website or the iPhone app. Keep
    // both answers available until they specify where they made the list.
    const queries = mx ? ['No aparece mi lista','mi lista en otro teléfono','¿Cómo paso mi lista a mi nuevo celular?','restaurar mi lista en otro celular']
      : ['my grocery list is missing','my list on another phone','How do I get my list onto my new phone?','restore my list on a new phone'];
    await page.goto(site);
    for (const query of queries) {
      await field.fill(query);
      await field.press('Enter');
      await expect(page.locator('[data-matches]')).toHaveAttribute('href',support.slice(0,-locale.length)+'browser-'+locale);
      await expect(page.locator('[data-matches]')).toBeFocused();
    }
    await field.fill(mx ? 'Pasar mis listas de la app a otro iPhone' : 'Move my saved lists to a different iPhone');
    await field.press('Enter');
    await expect(page.locator('[data-matches]')).toHaveAttribute('href',support.slice(0,-locale.length)+'recovery-'+locale);
    await expect(page.locator('[data-iphone-match]')).toHaveAttribute('href',support.slice(0,-locale.length)+'browser-'+locale);
    await page.goto(support);
    const options = page.locator('article:visible .answers > section:visible');
    for (const query of queries) {
      await field.fill(query);
      await field.press('Enter');
      expect(await options.evaluateAll(rows => rows.map(row => row.id))).toEqual(['browser-'+locale,'recovery-'+locale]);
      await expect(options.first().locator('summary')).toBeFocused();
      await expect(options.last().locator('.answer-copy > :first-child')).toContainText(mx ? 'pasar los registros' : 'move selected shopping records');
    }
    for (const [q,key] of [[mx?'no me llega el código':'I can’t sign in','signin-code'],[mx?'restaurar compras':'restore purchases','restore']]) {
      await field.fill(q);
      await field.press('Enter');
      await expect(options.first()).toHaveId(key+'-'+locale);
    }
    await field.fill(mx ? 'pasar mis listas de la app a otro iPhone' : 'move my saved lists to a different iPhone');
    await field.press('Enter');
    await expect(options).toHaveCount(1);
    await expect(options).toHaveId('recovery-'+locale);
    await expect(options.locator('.answer-copy > :first-child')).toContainText(mx ? 'pasar los registros' : 'move selected shopping records');
    await field.fill('xyzzxyzz');
    await field.press('Enter');
    await expect(page.locator('article:visible .empty button')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(options).toHaveCount(34);
    await expect(field).toBeFocused();
  });
}
