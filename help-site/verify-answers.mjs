import assert from 'node:assert/strict';
import {expect} from '@playwright/test';

const tasks = {
  en: [
    ['browser',['browser','lost my browser list'],['Restore previous list','Copy what’s left','clear site data'],'https://roominthecart.com/grocery-list/#worksheet'],
    ['download',['download','where can I install the app'],['no public App Store download'],'https://roominthecart.com/features/#web-tools'],
    ['barcode',['barcode','barcode won’t scan'],['type the digits'],'../privacy?lang=en#barcode-en'],
    ['currency',['pesos','dollars'],['USD or MXN'],'https://roominthecart.com/tools/grocery-cost-estimator/#trip-estimator'],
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
    ['currency',['pesos','dólares'],['MXN o USD'],'https://roominthecart.com/es/herramientas/calcular-gasto-del-super/#trip-estimator'],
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
        await expect(page).toHaveURL(url => url.hash === '#' + key + '-' + lang);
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
