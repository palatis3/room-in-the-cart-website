import {test, expect} from '@playwright/test';
import {useLocalHelp} from './help-host.mjs';

const help = 'https://help.roominthecart.com/support';
const queries = {
  restore: ['I already paid', 'ya pagué', 'paid but still free', 'no aparece mi suscripción', 'missing subscription', 'ya pagué y no tengo acceso'],
  'signin-code': ['I can’t sign in', 'no me manda el código', 'my code hasn’t arrived', 'no me llega el codigo', 'no sign in code', 'no recibo el código'],
  'household-invite': ['invitation code', 'código de invitación', 'accept an invitation', 'aceptar una invitación'],
  'invite-adult': ['my invitation expired', 'mi invitación caducó', 'invite', 'invitar',
    'invite another adult', 'invitar a otra persona', 'invite my partner', 'invitar a mi pareja'],
  renewal: ['I got charged', 'me cobraron', 'renewal date', 'cómo cancelo mi suscripción'],
  refund: ['how do I get a refund', 'me cobraron dos veces', 'subscription refund', 'necesito un reembolso', 'charged twice', 'cobro doble'],
  household: ['who can see my budget', 'quién ve mi presupuesto', 'price', 'precio',
    'how much is it?', 'cuánto cuesta', 'subscription price', 'precio de la suscripción'],
  'share-list': ['share a live list', 'la lista no se actualiza', 'shared list not syncing', 'compartir mi lista del súper'],
  'receipt-photo': ['my receipt photo won’t scan', 'no se lee la foto de mi ticket', 'receipt from email', 'no lee mi ticket', 'scan grocery receipt', 'escanear ticket de compra', 'scan a receipt from a screenshot', 'subir una captura de pantalla del ticket'],
  'receipt-draft': ['my iPhone locked during a receipt', 'se me borró mi ticket', 'where is my draft', 'se bloqueó mi iPhone al revisar un ticket', 'phone locked', 'se bloqueó mi teléfono'],
  offline: ['I have no signal', 'no hay señal', 'use my list offline', 'usar mi lista sin conexión', 'does this work offline', 'funciona sin internet'],
  'food-reminder': ['notifications stopped', 'no me llegan las notificaciones', 'food expiration tracker', 'fecha de caducidad',
    'how to keep track of food expiration dates', 'cómo controlar las fechas de caducidad', 'not getting reminders', 'no recibo notificaciones'],
  'message-safety': ['someone is bothering me', 'me molesta', 'block or report a message', 'bloquear o reportar un mensaje'],
  'delete-account': ['delete my account', 'eliminar mi cuenta'],
  contact: ['it crashes', 'la app se cierra', 'contact support', 'contactar a soporte',
    'customer service', 'servicio al cliente', 'Contact us', '¿Cómo contacto a soporte?', 'email support', 'correo de soporte'],
  'data-rights': ['privacy', 'privacidad', 'what data do you store', 'qué datos guardan'],
  'copy-list': ['Copy what’s left', 'Copiar lo que falta', 'copy my list', 'copiar lista', 'save my list', 'guardar lista',
    'how do I save a grocery list', '¿Cómo guardar la lista del súper?'],
  'two-stores': ['two stores', 'dos tiendas', 'compare two stops', 'comparar dos tiendas',
    'is a second store worth it', '¿Conviene ir a otra tienda?', 'compare prices','comparar precios',
    'price per pound','precio por kilo'],
  browser: ['browser','navegador','lost my web list','perdí mi lista del navegador',
    'recover my shopping list','recuperar lista de compras',
    'my list disappeared','se borró mi lista','switch browsers','cambiar de navegador',
    'my shopping list is gone','desapareció mi lista'],
  currency: ['dollars','pesos','price in pesos','cambiar moneda','recover my prices','recuperar mis precios',
    'lost my list prices','perdí los precios de mi lista'],
  download: ['download','descargar','install on iPhone','dónde descargo la app','where can I find the app','dónde consigo la app'],
  barcode: ['barcode','código de barras','barcode won’t scan','no lee el código de barras'],
  summary: ['send diagnostics', 'enviar diagnóstico', 'support summary', 'resumen de soporte'],
  'lost-phone': ['lost my iPhone', 'perdí mi celular'],
  backup: ['my pantry backup', 'pasar mi despensa'],
  recovery: ['recover old receipt', 'dónde está mi ticket', 'move my saved lists to a new phone', 'pasar mis listas a otro celular'],
  language: ['change my app language', '¿cómo cambio el idioma?'],
};

for (const lang of ['en','es']) {
  const mx = lang === 'es';
  const other = mx ? 'en' : 'es';
  const url = help + '?lang=' + lang + '#';
  const id = key => '#' + key + '-' + lang;
  test('Help finds every shortcut and common questions in ' + lang, async ({page}) => {
    await useLocalHelp(page);
    await page.goto(url + lang);
    const article = page.locator('article:visible');
    const search = article.getByRole('searchbox');
    const results = article.locator('.answers > section:visible');
    const links = await article.locator('.topics a').evaluateAll(items => items.map(a => [a.textContent, a.hash.slice(1)]));
    expect(links).toHaveLength(6);
    await expect(results).toHaveCount(34);
    const cases = Object.entries(queries).flatMap(([key,phrases]) =>
      phrases.filter((_,i) => i % 2 === Number(mx)).map(q => [q, key + '-' + lang]));
    for (const [query, expected] of [...links, ...cases]) {
      await search.fill(query);
      await expect(results.first(), query).toHaveAttribute('id',expected);
    }
    await search.fill(mx ? 'precios' : 'prices');
    expect(await results.evaluateAll(nodes => nodes.map(el => el.id).sort())).toEqual(
      ['estimate-list','household','past-price','two-stores'].map(key => key + '-' + lang));
    for (const [question, key] of [
      [mx ? 'precios de mi lista' : 'prices on my grocery list', 'estimate-list'],
      [mx ? '¿Cuánto costó la leche la semana pasada?' : 'What was milk last week?', 'past-price'],
      [mx ? '¿Qué precio tiene?' : 'How much does it cost?', 'household'],
      [mx ? 'perdí mi lista de Safari' : 'my Safari list disappeared', 'browser'],
      [mx ? 'perdí mi lista en el iPhone' : 'lost my list in the app', 'recovery'],
    ]) {
      await search.fill(question);
      await expect(results, question).toHaveCount(1);
      await expect(results.first(), question).toHaveAttribute('id',key + '-' + lang);
    }
    for (const phrase of mx ? ['lista perdida','se me perdió la lista del súper','mover mi lista','cambiar de dispositivo','mover mi lista a otro celular'] :
      ['my grocery list is missing','lost shopping list','move my list','move devices','move my shopping list to another phone']) {
      await search.fill(phrase);
      await expect(results).toHaveCount(2);
      await expect(results.first()).toHaveAttribute('id', 'browser-' + lang);
      await expect(results.last()).toHaveAttribute('id', 'recovery-' + lang);
    }
    await results.last().locator('> .answer > summary').click();
    const first = results.last().locator('.answer-copy > :first-child');
    await expect(first).toContainText(mx ? 'pasar los registros' : 'move selected shopping records');
    await search.fill(mx ? 'no encuentro mi lista' : 'I can’t find my list');
    await expect(results.first()).toHaveAttribute('id','browser-' + lang);
    await search.fill(mx ? '¿Cuánto cuesta?' : 'How much is it?');
    const membership = article.locator(id('household'));
    await membership.locator('summary').click();
    await expect(membership.locator('p').first()).toContainText(mx
      ? /gratis.*México.*no puedes contratar.*USD 24\.99 al año.*Apple/
      : /free.*U\.S\. and Mexico.*USD 24\.99 per year.*unavailable.*Mexico.*Apple/);
    await expect(membership.locator('a[href$="#compare-plans"]')).toHaveAttribute('href',
      'https://roominthecart.com' + (mx ? '/es/plan-gratis/' : '/free/') + '#compare-plans');
    await search.fill(mx ? 'contactar a soporte' : 'contact support');
    const contact = article.locator(id('contact'));
    await contact.locator('summary').click();
    await expect(contact.locator('a[href^="mailto:"]').first()).toHaveAttribute('href','mailto:hello@roominthecart.com');
    await search.fill('private-phrase-123');
    await expect(article.locator('.empty')).toBeVisible();
    expect(page.url()).not.toContain('private-phrase');
    await article.locator('.clear').click();
    await expect(search).toBeFocused();
    await expect(results).toHaveCount(34);
  });

  test('Help keeps the page usable on Back during a translated image in ' + lang, async ({page}) => {
    await useLocalHelp(page);
    await page.setViewportSize({width: 390, height: 844});
    await page.goto(url + lang);
    const search = page.getByRole('searchbox');
    const q = mx ? 'ticket' : 'receipt';
    await search.fill(q);
    await page.locator(id('receipt-photo') + ' summary').click();
    await page.locator('.switch-lang:visible').click();
    const target = page.locator('#receipt-photo-' + other);
    await target.locator('.focus-example button').click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.goBack();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(search).toHaveValue(q);
    await search.click();
    await expect(search).toBeFocused();
    await search.fill(mx ? 'ya pagué' : 'I already paid');
    await page.goto(url + 'recovery-' + lang);
    await expect(page.locator(id('recovery') + ' summary').first()).toBeInViewport();
    await expect(search).toHaveValue('');
  });

  test('Help keeps the preceding action clear of a linked answer in ' + lang, async ({page}) => {
    await useLocalHelp(page);
    await page.setViewportSize({width:390, height:844});
    await page.goto(url + 'receipt-draft-' + lang);
    await page.evaluate(() => document.fonts.ready);
    const current = page.locator(id('receipt-draft') + ' summary').first();
    const previous = page.locator(id('receipt-photo') + ' summary').first();
    const header = page.locator('.site-header');
    await expect.poll(async () => {
      const before = await previous.boundingBox();
      return before.y + before.height - (await header.boundingBox()).height;
    }).toBeLessThanOrEqual(1);
    expect((await current.boundingBox()).height).toBeGreaterThanOrEqual(44);
    // When the browser paints a keyboard ring on a deep link, keep it around the
    // heading and away from the first letter of each line in the answer body.
    await current.focus();
    await page.keyboard.press('Tab');
    await page.locator(id('receipt-draft')).focus();
    await expect(current).toHaveCSS('outline-style', 'solid');
    await expect(current).toHaveCSS('outline-offset', '3px');
    await current.focus();
    await page.keyboard.press('Shift+Tab');
    await expect(previous).toBeFocused();
    await expect(previous).toBeInViewport({ratio:1});
    await expect.poll(async () => (await previous.boundingBox()).y - (await header.boundingBox()).height).toBeGreaterThanOrEqual(-1);
  });

  test('Help supports screenshot zoom, escape and keyboard return in ' + lang, async ({page}) => {
    await useLocalHelp(page);
    await page.setViewportSize({width: 320, height: 568});
    for (const key of ['receipt-draft', 'receipt-photo', 'recovery', 'share-list', 'restore']) {
      await page.goto(url + key + '-' + lang);
      const row = page.locator(id(key));
      const preview = row.locator('.focus-example');
      await preview.scrollIntoViewIfNeeded();
      await expect.poll(() => preview.locator('img').evaluate(img => img.naturalWidth)).toBe(300);
      const button = preview.locator('button');
      await button.focus();
      await button.press('Enter');
      const zoom = page.locator('dialog[open]');
      await expect(zoom.locator('img')).toHaveAttribute('src',new RegExp('/'+key+'-'+lang+'-[0-9]+[.]webp$'));
      await zoom.locator('img').evaluate(image => image.decode());
      await zoom.locator('.magnify').press('Enter');
      const pan = zoom.locator('.pan');
      await expect(pan).toBeFocused();
      await expect.poll(() => pan.evaluate(el => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => pan.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
      await page.keyboard.press('ArrowLeft');
      await expect.poll(() => pan.evaluate(el => el.scrollLeft)).toBe(0);
      await page.keyboard.press('Escape');
      await expect(zoom).toHaveCount(0);
      await expect(button).toBeFocused();
      await expect(button).toBeInViewport();
    }
  });

  test('Help reflows shortcuts and instructions at 200 percent in ' + lang, async ({page}) => {
    await useLocalHelp(page);
    await page.goto(url + 'restore-' + lang);
    await page.evaluate(() => {document.documentElement.style.fontSize = '200%';});
    const article = page.locator('article:visible');
    for (const width of [320,390,844,1024,1440]) {
      await page.setViewportSize({width, height: 768});
      const sample = article.locator('.focus-example span').first();
      await expect.poll(() => sample.evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThan(170);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const last = article.locator('.topics a').last();
      await last.focus();
      await expect(last).toBeInViewport();
      if (width <= 390) expect((await last.boundingBox()).width).toBeGreaterThan(245);
      await article.locator('input').focus();
    }
  });

  test('The Contact address stays usable if copy fails in ' + lang, async ({page}) => {
    await page.setViewportSize({width:320,height:568});
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {value: {writeText:async value => {
        window.receivedAddress = value;
        throw new Error('Test clipboard denied');
      }}});
    });
    await page.goto(mx ? '/es/contacto/' : '/contact/');
    const shortcut = page.locator('.contact-intro .contact-shortcut');
    await expect(shortcut).toHaveAttribute('href','https://help.roominthecart.com/support?lang=' + lang + '#' + lang);
    await expect(shortcut).toBeInViewport();
    expect((await shortcut.boundingBox()).y).toBeLessThan((await page.locator('.contact-lead').boundingBox()).y);
    await page.locator('.contact-copy').click();
    expect(await page.evaluate(() => window.receivedAddress)).toBe('hello@roominthecart.com');
    await expect(page.locator('.copy-status')).toHaveText(mx ? /Selecciona/ : /Select/);
    await expect(page.locator('.contact-address')).toHaveAttribute('href','mailto:hello@roominthecart.com');
    await page.locator('#restore summary').click();
    await expect(page.locator('#restore p b')).toHaveText(mx ? 'Actualizar mi acceso a la planificación' : 'Refresh my planning access');
    await expect(page.locator('.contact-restore-guide')).toHaveAttribute('href',new RegExp('#restore-'+lang+'$'));
  });
}
