import {expect, test} from '@playwright/test';

const markets = [
  {directory:'/features/', planner:'/meal-planner/', eggs:'eggs', rice:'rice', ingredient:'eggs', additional:'cheddar', replacement:'broccoli',
    cook:'Cook with eggs', expression:'What can I cook with eggs and rice?',
    generic:'What can I cook with eggplant and cooked rice?', private:'What can I cook without eggs and rice?',
    cases:[
      ['weekly meal planner with grocery list','task-meals'], ['recipes by ingredients','task-meals'],
      ['grocery pickup missing items','task-pickup'], ['pantry staples list','task-restock'],
      ['recipe scaler','task-scaler'], ['how to double a recipe','task-scaler'],
      ['grocery bill calculator','task-estimate'], ['iphone grocery list','task-shopping'],
      ['how to share a grocery list on iphone','task-shared'], ['pantry inventory app','task-food'],
      ['family meal planner','task-household'], ['Room in the Cart pricing','task-free'],
      ['subscription','task-free'], ['reminders','check-a-food-date'], ['Apple Reminders','copy-reminders'],
      ['grocery prices','task-calculator'], ['grocery price book','task-pricebook'],
      ['how to compare grocery prices','task-calculator'], ['print','task-list'], ['works offline','task-shopping'], ['cheap store','task-secondstore'],
      ['free tools','task-list'], ['share my list','task-shared'], ['compare prices','task-calculator'],
      ['family','task-free'], ['food going bad','check-a-food-date'], ['plan my week','task-meals'],
      ['dates','printed-package-date'], ['food dates','printed-package-date'], ['sharing','task-shared'],
      ['expiration date','printed-package-date'], ['expiry','printed-package-date'], ['what should I use first','check-a-food-date'], ['use soon','check-a-food-date'],
      ['coupon expiry','check-a-coupon'], ['draft','finish-receipt-draft'], ['phone locks','finish-receipt-draft'], ["yesterday’s receipt",'finish-receipt-draft'],
      ['scan my grocery receipt','review-receipt-photo'], ["what’s in my pantry",'food-by-location'],
      ['I used two eggs','talk-or-type'], ['family plan','task-free'], ['new phone','task-household'],
      ['restore my records','recover-records'], ['share a live list','task-shared'],
      ['how much is it?','task-free'], ['prices on my grocery list','task-estimate'], ['what was milk last week','task-pricebook'],
      ['price of the app','task-free'], ['subscription price','task-free'], ['how much does the app cost','task-free'],
      ['compare prices between two stores','task-secondstore'], ['compare prices per pound','task-calculator'],
      ['price my grocery list','task-estimate'],['compare prices at two stores','task-secondstore'],
    ]},
  {directory:'/es/funciones/', planner:'/es/plan-de-comidas/', eggs:'huevo', rice:'arroz', ingredient:'huevos', additional:'cebolla', replacement:'jitomate',
    cook:'Ver qué cocinar con huevo', expression:'¿Qué puedo cocinar con cuatro huevos y arroz?',
    generic:'¿Qué cocino con berenjena y arroz cocido?', private:'¿Qué puedo cocinar sin huevos y arroz?',
    cases:[
      ['menú semanal con lista de compras','task-meals'], ['recetas por ingredientes','task-meals'],
      ['huevo con jitomate','task-recipes'], ['lista de despensa básica','task-restock'],
      ['calculadora de porciones','task-scaler'], ['pedido incompleto','task-pickup'],
      ['calculadora de compras','task-estimate'], ['app para lista de compras','task-shopping'],
      ['comparar precios del súper','task-calculator'], ['historial de precios del súper','task-pricebook'], ['recetario digital','task-library'],
      ['lista de compras compartida','task-shared'], ['menú familiar semanal','task-household'],
      ['Room in the Cart precio','task-free'], ['suscripción','task-free'], ['recordatorios','check-a-food-date'], ['recordatorios de Apple','copy-reminders'],
      ['imprimir','task-list'], ['sin internet','task-shopping'], ['tienda barata','task-secondstore'],
      ['herramientas gratis','task-list'], ['compartir mi lista','task-shared'], ['comparar precios','task-calculator'],
      ['familia','task-free'], ['pareja','task-free'], ['comida por vencer','check-a-food-date'],
      ['preparar la semana','task-meals'], ['qué hago con lo que tengo','task-meals'],
      ['fecha de caducidad','printed-package-date'], ['vencimiento','printed-package-date'], ['por caducar','check-a-food-date'],
      ['usar primero','check-a-food-date'], ['primero','check-a-food-date'], ['¿qué uso primero?','check-a-food-date'],
      ['vencimiento de un cupón','check-a-coupon'], ['borrador','finish-receipt-draft'], ['bloqueé la pantalla','finish-receipt-draft'], ['ticket de ayer','finish-receipt-draft'],
      ['solo comida','review-receipt-photo'], ['qué hay en mi despensa','food-by-location'],
      ['usé dos huevos','talk-or-type'], ['plan familiar','task-free'], ['cambié de teléfono','task-household'],
      ['recuperar mis registros','recover-records'], ['lista en tiempo real','task-shared'],
      ['qué precio tiene','task-free'], ['precios de mi lista','task-estimate'], ['cuánto costó la leche la semana pasada','task-pricebook'],
      ['precio de la app','task-free'], ['precio de la suscripción','task-free'], ['cuánto cuesta la aplicación','task-free'],
      ['comparar precios de dos tiendas','task-secondstore'], ['comparar precios por kilo','task-calculator'],
      ['precios de mi lista','task-estimate'], ['comparar precios entre tiendas diferentes','task-secondstore'],
      ['fechas','printed-package-date'], ['compartir','task-shared'],
    ]},
];

for (const m of markets) {
  for (let start = 0; start < m.cases.length; start += 10) test('common questions ' + (start+1) + '–' + Math.min(m.cases.length,start+10) + ' land on the right action in ' + m.directory, async ({page}) => {
    await page.goto(m.directory);
    const input = page.getByRole('searchbox');
    for (const [query, id] of m.cases.slice(start, start + 10)) {
      await input.fill(query);
      await input.press('Enter');
      const target = page.locator('#' + id + (id.startsWith('task-') ? '' : ' > summary'));
      const result = page.locator('[data-matches]');
      const href = await result.getAttribute('href');
      if (!href.startsWith('#')) {
        // Assigning link.hash makes the card's href absolute. Both ways
        // of opening the task must keep the same origin, query and fragment.
        const destination = new URL(await target.getAttribute('href'),page.url());
        expect(destination.origin).toBe(new URL(page.url()).origin);
        expect(new URL(href,page.url()).href).toBe(destination.href);
        await expect(result, query).toBeFocused();
        await expect(result, query).toBeInViewport();
      } else {
        await expect(target, query).toBeFocused();
      }
    }
    if (start !== 0) return;
    await input.fill(m.cases.find(([,id]) => id === 'printed-package-date')[0]);
    await page.locator('#printed-package-date a').click();
    await expect(page).toHaveURL(/#package-date$/);
    await expect(page.locator('#package-date')).toHaveAttribute('open', '');
  });

  test('the search arrow stays under the finger and direct results stay by the question in ' + m.directory, async ({page}) => {
    const mx = m.directory.startsWith('/es/');
    await page.goto(m.directory);
    const input = page.getByRole('searchbox');
    const arrow = page.locator('.fl-search-row button');
    const result = page.locator('[data-matches]');
    for (const width of [360,393,1280]) {
      await page.setViewportSize({width, height:852});
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => window.scrollTo(0,0));
      const before = await arrow.boundingBox();
      for (const query of (mx ? ['c','compartir lista','compartir con mi pareja'] : ['s','partner','share with my partner'])) {
        await input.fill(query);
        const box = await arrow.boundingBox();
        expect(Math.abs(box.y - before.y), query).toBeLessThanOrEqual(2);
        expect(Math.abs(box.x - before.x), query).toBeLessThanOrEqual(2);
      }
      await page.mouse.click(before.x+before.width/2, before.y+before.height/2);
      await expect(page).toHaveURL(url => url.pathname === m.directory);
      await expect(result).toBeFocused();
      await expect(result).toHaveCSS('background-color','rgb(234, 245, 212)');
      await expect(input).toBeInViewport();
      await expect(result).toHaveAttribute('href',/compartida|shared-grocery|shared-list/);
      await input.clear();
    }
  });

  test('named tools open the usable step and Back preserves the question in ' + m.directory, async ({page}) => {
    const mx = m.directory.startsWith('/es/');
    const routes = [
      ['recipe scaler', 'calculadora de porciones', 'scaler', '#card-servings'],
      ['black bean quesadillas', 'enfrijoladas', 'meals', mx ? '#enfrijoladas' : '#black-bean-quesadillas'],
      ['copy what’s left', 'copiar lo que falta', 'shared', '#web-copy'],
      ['save my list', 'guardar lista', 'list', '#worksheet'],
      ['scrambled eggs with tomatoes', 'huevo con jitomate', 'recipes', '#recipe-card'],
      ['grocery pickup missing items', 'pedido incompleto', 'pickup', '#unpack-order'],
      ['pantry staples list', 'lista de despensa básica', 'restock', '#restock-checklist'],
      ['grocery bill calculator', 'calculadora de compras', 'estimate', '#trip-estimator'],
    ];
    await page.setViewportSize({width:360, height:740});
    await page.goto(m.directory);
    const input = page.getByRole('searchbox');
    for (const [en,es,tool,fragment] of routes) {
      const query = mx ? es : en;
      const initial = await page.locator('#task-' + tool).getAttribute('href');
      await input.fill(query);
      const action = page.locator('[data-matches]');
      await expect(action).toHaveAttribute('href', new URL(initial + fragment, page.url()).href);
      await action.click();
      await expect(page).toHaveURL(url => url.pathname === initial && url.hash === fragment);
      await expect(page.locator(fragment)).toBeInViewport();
      await page.goBack();
      await expect(input).toHaveValue(query);
      await input.clear();
      await expect(page.locator('#task-' + tool)).toHaveAttribute('href',initial);
    }
  });

  test('the tomato egg dish opens the recipe while groceries open the finder in ' + m.directory, async ({page}) => {
    const mx = m.directory.startsWith('/es/');
    const queries = mx
      ? ['Receta de huevos con jitomate', '¿Cómo preparar huevos con jitomate?', 'Cómo hacer huevos revueltos con tomate para dos']
      : ['Tomato eggs', 'How to make scrambled eggs with tomatoes', 'scrambled eggs with tomatoes recipe', 'Recipe for tomato eggs for two'];
    await page.goto(m.directory);
    const input = page.getByRole('searchbox');
    const result = page.locator('[data-matches]');
    const recipe = new URL(mx ? '/es/recetas/#recipe-card' : '/recipes/#recipe-card', page.url());
    for (const query of queries) {
      await input.fill(query);
      await expect(result, query).toBeVisible();
      await expect(result, query).toHaveAttribute('href', recipe.href);
    }
    await input.fill(mx ? '4 huevos y 1 jitomate' : '4 eggs and 1 tomato');
    await expect(result).toHaveAttribute('href', new URL(m.planner + '#ingredient-dinners', page.url()).href);
  });

  test('ingredient suggestions open local dinner tools and respect existing amounts in ' + m.directory, async ({page}) => {
    const requests = [];
    page.on('request', request => requests.push(request.url()));
    await page.goto(m.directory);
    const input = page.getByRole('searchbox');
    await input.fill(m.ingredient);
    await expect(page.locator('#talk-or-type')).toBeVisible();
    await expect(page.locator('[data-matches]')).toContainText(m.cook);
    await page.locator('[data-matches]').click();
    await expect(page).toHaveURL(url => url.pathname === m.planner && url.hash === '#ingredient-dinners');
    const finder = page.locator('.wm-match-form');
    const foods = finder.locator('[name=food]');
    const amounts = finder.locator('[name=available]');
    await expect(foods).toHaveCount(1);
    await expect(foods.first()).toHaveValue(m.eggs);
    await expect(amounts.first()).toHaveValue('');
    await expect(page.locator('[data-match-results] article')).toHaveCount(0);
    await amounts.first().fill('4');
    await expect(page.locator('[data-match-results] article').first()).toContainText(m.eggs === 'eggs' ? /egg/i : /huevo/i);
    await finder.locator('[data-add-food]').click();
    await foods.nth(1).selectOption(m.rice);
    await amounts.nth(1).fill('7');
    const draftKey = 'roominthecart:weekly-menu:v1:' + (m.eggs === 'eggs' ? 'en-US' : 'es-MX') + ':example';
    const readDraft = () => page.evaluate(key => localStorage.getItem(key), draftKey);
    const before = await readDraft();
    expect(before).toBeTruthy();
    await page.goBack();
    await expect(input).toHaveValue(m.ingredient);
    await input.fill(m.expression);
    await input.press('Enter');
    await expect(page.locator('[data-matches]')).toBeFocused();
    await expect(page.locator('[data-matches]')).toHaveAttribute('href', /#ingredient-dinners$/);
    await page.keyboard.press('Enter');
    await expect(foods).toHaveCount(2);
    await expect(amounts.nth(0)).toHaveValue('4');
    await expect(amounts.nth(1)).toHaveValue('7');
    expect(await readDraft()).toBe(before);
    await page.reload();
    await expect(amounts.nth(0)).toHaveValue('4');
    await expect(amounts.nth(1)).toHaveValue('7');
    await page.goBack();
    await input.fill(m.additional);
    await page.locator('[data-matches]').click();
    await expect(foods).toHaveCount(3);
    await expect(foods.first()).toHaveValue(m.additional);
    await expect(amounts.first()).toHaveValue('');
    await expect(amounts.nth(1)).toHaveValue('4');
    await expect(amounts.nth(2)).toHaveValue('7');
    expect(await readDraft()).toBe(before);
    await foods.first().selectOption(m.replacement);
    await amounts.first().fill('2');
    await page.reload();
    await expect(foods).toHaveCount(3);
    await expect(foods.first()).toHaveValue(m.replacement);
    await expect(amounts.first()).toHaveValue('2');
    const urls = requests.map(raw => new URL(raw));
    const params = urls.flatMap(url => [...url.searchParams.values()]);
    expect(params).not.toContain(m.ingredient);
    expect(params).not.toContain(m.expression);
    expect(urls.some(url => decodeURI(url.pathname).includes(m.expression))).toBe(false);
    expect(urls.some(url => /\/assets\/v\/[a-f0-9]{24}\/feature-library-search\.js$/.test(url.pathname))).toBe(true);
  });

  test('unsupported or excluded foods leave quantities and the saved menu untouched in ' + m.directory, async ({page}) => {
    await page.goto(m.directory);
    for (const query of [m.generic, m.private]) {
      await page.getByRole('searchbox').fill(query);
      await page.locator('[data-matches]').click();
      await expect(page).toHaveURL(url => url.pathname === m.planner);
      await expect(page.locator('#weekly-menu')).toHaveAttribute('data-ready','true');
      await expect(page.locator('.wm-match-form [name=food]')).toHaveCount(0);
      await expect(page.locator('[data-match-results] article')).toHaveCount(0);
      await page.goBack();
    }
  });
}
