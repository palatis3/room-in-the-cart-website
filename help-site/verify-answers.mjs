import assert from 'node:assert/strict';
import {expect} from '@playwright/test';

const tasks = {
  en: [
    ['browser',['browser','lost my browser list'],['Restore previous list','Copy what’s left','clear site data'],'https://roominthecart.com/grocery-list/#worksheet'],
    ['download',['download','where can I install the app'],['no public App Store download'],'https://roominthecart.com/features/#web-tools'],
    ['barcode',['barcode','barcode won’t scan'],['type the digits'],'../privacy?lang=en#barcode-en'],
    ['currency',['pesos','dollars','Can I estimate my grocery list in pesos?'],['USD or MXN'],'https://roominthecart.com/tools/grocery-cost-estimator/#trip-estimator'],
    ['household', ['How much does the plan cost in Mexico?', 'Is it free in Mexico?', 'Can I subscribe to Household in Mexico?', 'Can I buy the plan in pesos?', 'How much is the plan in Mexico?',
      'How much does it cost in Mexico?', 'How much is it a year?', 'How much is Household per year?',
      'How much is the app?', 'Is it free?', 'How much per month?'],
      ['will be free in the U.S. and Mexico', 'USD 24.99 per year in the U.S.', 'New subscriptions are unavailable in the Mexico App Store'],
      'https://roominthecart.com/free/#compare-plans'],
    ['share-list', ['Can I send my list via WhatsApp?', 'Can I share my grocery list on WhatsApp?', 'Do I need to pay to share a list?', 'How much does it cost to share a grocery list?'],
      ['Choose how to send', 'Free sends a dated copy', 'U.S. Household plan', 'USD 24.99 per year', 'New subscriptions are unavailable in the Mexico App Store'], 'https://roominthecart.com/free/#milk-check'],
    ['signin-code', ['my code didn’t arrive', "didn't get my code", 'resend login code'], ['Email me a code', 'Verify code'], '#contact-en'],
    ['message-safety', ['block sender', 'report an unwanted message'], ['My requests', 'Review family requests', 'Include an excerpt', 'Confirm block'], '../privacy?lang=en#reporting-en'],
    ['food-reminder', ['remind me before food expires', 'reminder', 'food'], ['My check day', 'Save check date', 'Turn on daily notifications'], 'https://roominthecart.com/iphone/food-inventory/#package-date'],
    ['trip-priority', ['remind me before checkout', 'Remind me about milk before I leave the store'], ['Shop', 'Done', 'unchecked'], 'https://roominthecart.com/iphone/grocery-shopping/#trip-priority'],
    ['household-invite', ['my partner invited me', 'join a US household from Mexico'], ['two planning spots', 'trip accepts requests'], 'https://roominthecart.com/free/#cross-border-invite'],
    ['recovery', ['get my lists back', 'old receipts'], ['Generate recovery key', 'Import reviewed copies', 'Share prepared text', 'original iPhone'], '#receipt-draft-en'],
  ],
  es: [
    ['browser',['navegador','perdí mi lista del navegador'],['Recuperar lista anterior','Copiar lo que falta','elimina los datos'],'https://roominthecart.com/es/lista-del-super/#worksheet'],
    ['download',['descargar','dónde instalar la app'],['no está disponible para descargar'],'https://roominthecart.com/es/funciones/#web-tools'],
    ['barcode',['código de barras','no lee el codigo de barras'],['escribe los números'],'../privacy?lang=es#barcode-es'],
    ['currency',['pesos','dólares','¿Puedo calcular mi lista en pesos?'],['MXN o USD'],'https://roominthecart.com/es/herramientas/calcular-gasto-del-super/#trip-estimator'],
    ['household', ['¿Cuánto cuesta el plan en México?', '¿Es gratis en México?', '¿Puedo contratar Hogar en México?', 'Comprar el plan en pesos', 'cual es el precio del plan en pesos',
      '¿Cuánto cuesta en México?', '¿Cuánto cuesta al año?', '¿Cuánto vale el plan?',
      '¿Cuánto cobran por el plan?', '¿Cuánto sale el plan Hogar?', '¿Qué precio tiene el plan?',
      '¿Es gratis?', '¿Cuánto al mes?'],
      ['será gratis en México y EE. UU.', 'En la App Store de México no puedes contratar el plan Hogar', 'El precio previsto en EE. UU. es de USD 24.99 al año'],
      'https://roominthecart.com/es/plan-gratis/#compare-plans'],
    ['share-list', ['¿Puedo enviar mi lista por WhatsApp?', '¿Cómo mando mi lista del súper por WhatsApp?', '¿Cuánto cuesta compartir una lista?', '¿Hay que pagar para enviar una lista del súper?'],
      ['Elegir cómo enviarlo', 'Con el plan gratis envías una copia con fecha', 'plan Hogar de EE. UU.', 'USD 24.99 al año', 'En la App Store de México no puedes contratarlo'], 'https://roominthecart.com/es/plan-gratis/#milk-check'],
    ['signin-code', ['no me llega el código', 'no me llega el codigo', 'código'], ['Enviarme un código por correo', 'Verificar código'], '#contact-es'],
    ['message-safety', ['mensaje', 'bloquear', 'reportar un mensaje', 'mensaje molesto'], ['Mis solicitudes', 'Revisar solicitudes de la familia', 'Incluir un fragmento', 'Confirmar bloqueo'], '../privacy?lang=es#reporting-es'],
    ['food-reminder', ['recordatorio', 'fecha de caducidad', 'avísame antes de que caduque'], ['Mi día de revisión', 'Guardar fecha de revisión', 'Activar las notificaciones diarias'], 'https://roominthecart.com/es/iphone/inventario-de-alimentos/#package-date'],
    ['trip-priority', ['aviso antes de salir del súper', 'que no se me olvide la leche antes de pagar'], ['Compras', 'motivo de tu compra', 'la app te avisa'], 'https://roominthecart.com/es/iphone/compras-del-super/#trip-priority'],
    ['household-invite', ['mi pareja me invitó', 'unirme a un hogar de Estados Unidos desde México'], ['dos lugares', 'acepta solicitudes'], 'https://roominthecart.com/es/plan-gratis/#cross-border-invite'],
    ['recovery', ['recuperar mis listas', 'mis tickets anteriores', 'mis recibos viejos'], ['Generar clave de recuperación', 'Importar las copias revisadas', 'Compartir texto preparado', 'iPhone original'], '#receipt-draft-es'],
  ],
};

// Replay shoppers' own words, check the first result and follow the answer in each language.
export async function verifyHelpAnswers(browser, base) {
  const page = await browser.newPage({viewport: {width: 375, height: 812}, hasTouch: true});
  try {
    for (const [lang, cases] of Object.entries(tasks)) {
      const article = page.locator('article:visible');
      const visible = article.locator('.answers > section:visible');
      for (const [key, queries, instructions, destination] of cases) {
        await page.goto(base + '/support/?lang=' + lang);
        for (const query of queries) {
          await article.getByRole('searchbox').fill(query);
          await expect(visible.first(), query).toHaveAttribute('id', key + '-' + lang);
        }
        const result = visible.first();
        await result.locator('summary').first().tap();
        const copy = result.locator('.answer-copy');
        assert.ok(await copy.isVisible());
        const text = await copy.innerText();
        for (const instruction of instructions) assert.ok(text.includes(instruction), instruction);
        assert.ok(await copy.locator('a[href="' + destination + '"]').isVisible(), destination);
        if (key === 'share-list') {
          const guide = lang === 'es' ? '/es/iphone/lista-del-super-compartida/' : '/iphone/shared-grocery-list/';
          const price = copy.locator('p').nth(1);
          await expect(price).toContainText('USD 24.99');
          await expect(price.locator('a')).toHaveAttribute('href', 'https://roominthecart.com' + guide + '#web-copy');
        }
        await expect(page).toHaveURL(url => url.hash === '#' + key + '-' + lang);
      }
      // A rating search brings the recipe actions to the top of the browser
      // answer. Clearing it must put the original list instructions back.
      const mx = lang === 'es';
      await page.goto(base + '/support/?lang=' + lang);
      const search = article.getByRole('searchbox');
      const browserAnswer = article.locator('#browser-' + lang);
      const heading = browserAnswer.locator('summary h3');
      const originalTitle = await heading.textContent();
      const first = browserAnswer.locator('.answer-copy > :first-child');
      const originalFirst = await first.textContent();
      for (const query of mx
        ? ['eliminar mi calificación', 'editar mi calificacion', '¿Cómo cambio la calificación de los huevos con jitomate?']
        : ['remove my rating', 'edit my recipe rating', 'How can I change my tomato egg rating?']) {
        await search.fill(query);
        await expect(visible, query).toHaveCount(1);
        await expect(heading, query).toBeVisible();
        await expect(heading, query).toContainText(mx ? 'calificación de la receta' : 'recipe rating');
      }
      await search.press('Enter');
      await expect(page).toHaveURL(url => url.hash === '#browser-' + lang);
      await expect(first).toBeVisible();
      for (const step of mx
        ? ['mismo navegador', 'Actualizar calificación', 'Eliminar mi calificación', 'antes de borrar los datos del sitio', 'sigue contando en el promedio']
        : ['same browser', 'Update rating', 'Remove my rating', 'before clearing site data', 'leaves your rating in the average']) {
        await expect(first).toContainText(step);
      }
      await expect(first.locator('a')).toHaveAttribute('href', 'https://roominthecart.com/' + (mx ? 'es/recetas/' : 'recipes/'));
      await search.fill('');
      await expect(heading).toHaveText(originalTitle);
      await expect(first).toHaveText(originalFirst);
      for (const query of mx
        ? ['eliminar mi calificación de la App Store', 'editar mi reseña de la app']
        : ['remove my App Store rating', 'edit my App Store review']) {
        await search.fill(query);
        await expect(browserAnswer, query).toBeHidden();
      }
      for (const [query, answer] of [
        [mx ? '¿Cuánto cuesta mi lista compartida?' : 'How much does my shared list cost?', 'estimate-list'],
        [mx ? 'costo de envío' : 'delivery fee', 'receipt-fee'],
        [mx ? '¿Cuánto pagué por los huevos?' : 'How much did I pay for eggs?', 'past-price'],
      ]) {
        await search.fill(query);
        await expect(visible.first(), query).toHaveAttribute('id', answer + '-' + lang);
      }
      const unrelated = lang === 'es'
        ? ['¿Es gratis WhatsApp en México?', '¿Puedo enviar mi ticket por WhatsApp?', '¿Cuánto cuesta un plan de comidas en México?',
           '¿Cuánto vale un kilo de frijoles?', '¿Cuánto me cobraron por el plan?', '¿Cuánto vale el plan de comidas?',
           '¿Cuánto cuesta un plan de comidas al año?']
        : ['Is WhatsApp free in Mexico?', 'Can I send my receipt via WhatsApp?', 'How much is a meal plan in Mexico?',
           'Is the delivery free?', 'How much was I charged for the plan?', 'How much is the meal plan?',
           'How much does an annual meal plan cost?', 'What did I pay for the app?'];
      for (const query of unrelated) {
        await article.getByRole('searchbox').fill(query);
        await expect(article.locator('#household-' + lang + ', #share-list-' + lang).filter({visible:true}), query).toHaveCount(0);
      }
      // A person who browses without typing must also find the sign-in and invitation answers.
      for (const key of ['signin-code', 'household-invite']) {
        await page.goto(base + '/support/?lang=' + lang + '#household-' + lang);
        await article.locator('#household-' + lang + ' a[href="#' + key + '-' + lang + '"]').tap();
        await page.waitForURL(url => url.hash === '#' + key + '-' + lang);
        assert.ok(await article.locator('#' + key + '-' + lang + ' .answer-copy').isVisible());
      }
      await article.getByRole('searchbox').fill(lang === 'en' ? 'receipt' : 'ticket');
      await expect(page, 'a new search leaves the previous hidden topic').toHaveURL(url => url.hash === '#' + lang);
      for (const key of ['receipt-photo', 'receipt-draft', 'recovery']) {
        const row = article.locator('#' + key + '-' + lang);
        if (await row.locator('details.answer').getAttribute('open') !== null) await row.locator('summary').first().tap();
        await expect(row.locator('.search-hint'), key + ' disambiguation').toBeVisible();
      }
    }
  } finally {
    await page.close();
  }
}
