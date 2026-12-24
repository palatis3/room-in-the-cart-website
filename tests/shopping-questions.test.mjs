import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {shoppingQuestion,searchIntent} from '../src/assets/feature-library-search.js';

test('Help and Features ship identical bilingual question rules', async () => {
  const html = await readFile(new URL('../help-site/public/support/index.html',import.meta.url),'utf8');
  const source = html.split('// Shared question rules (generated)\n')[1]?.split('\n// End question rules')[0];
  assert.equal(source,shoppingQuestion.toString(),'Run node tools/sync-help-questions.mjs');
});

test('prices are attached to the right question even with punctuation or extra words', () => {
  for (const [task,action,...queries] of [
    ['app-cost','plans','How much does the app cost?','¿Cuánto cuesta usar la app?','Precio de la suscripción','app membership fee','¿Tengo que pagar por la aplicación?','Is this app free?'],
    ['app-cost','plans','What would it cost for both of us to plan together per year?', '¿Cuánto cuesta al año planear juntos?'],
    ['join-household','plans','I was invited to join from Mexico','Me invitaron a un hogar de Estados Unidos'],
    ['app-cost','plans','Is it free?', '¿Es gratis?', 'How much is the app?', '¿Qué precio tiene el plan?', 'How much per month?', '¿Cuánto al mes?'],
    ['app-cost','plans','How much is Household per year?', '¿Cuánto vale el plan?', '¿Cuánto sale el plan Hogar?', '¿Cuánto cobran por el plan?'],
    ['send-copy','shared','How much to share a list?', '¿Cuánto cuesta compartir una lista?', 'Do I need to pay to share a list?'],
    ['last-price','priceHistory','How much did I pay for eggs?', '¿Cuánto pagué por los huevos?', 'What did I pay for rice on my last grocery list?'],
    ['send-copy','shared','Does it cost money to share my list?', '¿Cuánto cuesta compartir mi lista con mi pareja?'],
    ['send-copy','shared','How much does sharing my list cost?', '¿Tiene costo compartir mi lista?', 'Is sharing a grocery list free?', '¿Compartir la lista del súper tiene costo?'],
    ['send-copy','shared','What is the cost of sharing a shopping list?', '¿Cuál es el precio de compartir una lista?', '¿Tiene algún costo compartir la lista?'],
    ['old-receipt','receipt','How much was my last shopping list?', '¿Cuánto me costó la última lista del súper?'],
    ['old-receipt','receipt','How much was my last grocery bill?', '¿Cuánto me costó la última compra?', 'What did I spend on my last grocery trip?', '¿Cuánto gasté en mi última compra del súper?'],
    ['old-receipt','receipt','What was the total on my last grocery bill?', '¿Cuál fue el total de mi compra anterior?', 'How much was our last grocery bill?'],
    ['last-price','priceHistory','How much did milk cost on my last grocery bill?', '¿Cuánto me costó la leche en mi última compra?', 'How much was cereal on my last shopping list?'],
    ['list-cost','estimate','How much will my shared list cost?', '¿Cuánto cuesta mi lista compartida?'],
    ['list-cost','estimate','How much will I spend on my next grocery trip?', '¿Cuánto gastaré en la próxima compra?', '¿Me alcanza para la siguiente compra?'],
    ['list-cost','estimate','How much does our shared grocery list cost?', '¿Cuánto cuesta la lista del súper que compartimos?', 'How much will my next grocery bill be?', '¿Cuánto costará mi lista del súper?'],
    ['app-cost','plans','How much is it?', 'How much does it cost?', '¿Cuánto cuesta?', '¿Qué precio tiene?'],
    ['list-cost','estimate','prices on my shopping list', 'precios de mi lista', 'the prices for my grocery list','precios de la lista del súper'],
    ['lost-list','listHelp','lista perdida', 'lost shopping list', 'no encuentro mi lista', 'Se me perdió la lista del súper'],
    ['last-price','priceHistory','What was milk last week?', '¿Cuánto costó la leche la semana pasada?'],
    ['list-cost','estimate','Can I keep my groceries under $75?','¿Me alcanza para el súper?'],
    ['old-receipt','receipt','Check a grocery receipt from last week','Ver el ticket de hace tres semanas'],
    ['receipt-fee','receipt','Keep shipping on my receipt only', 'Registrar el cargo por envío en el ticket'],
    ['dinner-ideas','dinner','What could I make for dinner?','¿Qué puedo hacer de cenar con lo que queda?'],
    ['scale-recipe','scale','Adjust this recipe for eight people', 'Cambiar las porciones de una receta'],
    ['phone-list','listHelp','Bring my saved lists to a different phone', 'Cómo paso las listas a otro iPhone'],
    ['restore-paid','restore','I paid for Household. Do I buy it again on another phone?', 'Pagué Hogar y tengo otro teléfono','¿Cómo puedo restaurar mis compras?'],
    ['list-cost','estimate','How much will my shopping list cost','¿Cuánto cuesta mi lista del súper?', 'estimate the cost of my basket', '¿Cuánto sale el mandado?'],
    ['last-price','priceHistory','What did I pay last time?', '¿Cuánto pagué la última vez?', 'what was the price on my last trip?'],
    ['pack-size','packs','Which size should I buy?', '¿Cómo decido qué tamaño comprar?','Cuál presentación me conviene'],
    ['stores','stores','Prices at two supermarkets','precios en dos supermercados','compare both stores','savings after driving to another supermarket','¿vale la pena ir a otro súper con la gasolina?'],
    ['short-order','shortage','Some groceries weren’t delivered','No llegaron todos mis productos','Missing items in my order','me faltan productos de mi pedido'],
    ['send-copy','shared','Can I send my list for free?','text someone what I still need','mandar por mensaje lo que falta', '¿Puedo mandar mi lista sin pagar?', 'can I share my shopping list without a subscription'],
    ['lost-list','listHelp','My grocery list is missing', 'No aparece mi lista', 'se me perdió la lista del súper'],
    ['move-list','listHelp','my list on another phone','mi lista en otro teléfono','how do I get my list onto my new phone','¿Cómo paso mi lista a mi nuevo celular?', 'restore my list on a new phone'],
    ['browser-list','listHelp','Transfer my list between browsers','transferir mi lista de un navegador a otro']
  ]) {
    for (const query of queries) {
      assert.equal(shoppingQuestion(query),task,query);
      for (const locale of ['en-US','es-MX']) assert.equal(searchIntent(query,locale).action,action,query);
    }
  }
});

test('a broad request for prices offers choices without inferring a purchase', () => {
  for (const term of ['prices', 'precios']) {
    assert.equal(shoppingQuestion(term), 'price-options');
    for (const language of ['en-US','es-MX']) {
      assert.deepEqual(searchIntent(term,language).ids, ['task-estimate','task-pricebook','task-calculator','task-free']);
    }
  }
});

test('protect other meanings of missing, list, price, transfer and delivery', () => {
  for (const query of ['restore purchases','restore my subscription on another phone','ya pagué Hogar y cambié de teléfono']) {
    assert.equal(shoppingQuestion(query),'restore-paid');
    assert.equal(searchIntent(query,'es-MX').action,'restore');
  }
  for (const query of ['missing subscription','no aparece mi suscripción',
    'where is my grocery receipt','mi ticket no aparece','no me llegó el código','how do I get another expired invitation in Mexico','will it snow tomorrow',
    'pasa el autobús mañana','a reminder to pay for my subscription','se venció la invitación de México','I didn’t get my code','I lost my phone',
    'why doesn’t my shared list sync','lost my list prices','perdí los precios de mi lista','is my list available offline',
    'how do I get a refund for missing items in my order','precio en pesos','copy what’s left','how do I get an invitation',
    'what was my password last week', 'lost my list of prices', 'cuánto cuesta cancelar', 'how much was my refund',
    'How much is a meal plan?', '¿Cuánto vale el plan de comidas?', 'Is the delivery free?', '¿Cuánto vale un kilo de frijoles?',
    'How much was I charged for the plan?', '¿Cuánto me cobraron por el plan?', 'What did I pay for the app?',
    'How much does an annual meal plan cost?', '¿Cuánto cuesta un plan de comidas al año?',
    'How much will my next camping trip cost?', '¿Cuánto gastaré en la próxima compra de una suscripción?',
    'How much was my last subscription bill?', '¿Cuánto cuesta compartir una foto?', 'Is sharing a photo free?',
    'I already paid','I reinstalled the app','grocery price book','free tools','reminders','no signal','help with my privacy']) {
    assert.equal(shoppingQuestion(query),'',query);
  }
});

test('a receipt image and a date alert have different destinations from a draft or a coupon', () => {
  for (const [en,es,key] of [
    ['Do they get my pantry when I share a list?','Si comparto mi lista, ¿también se ve mi alacena?', 'send-list-copy'],
    ['Remind me about milk before checkout','Un aviso de la leche antes de pagar','trip-priority'],
    ['Can I scan this receipt photo?', 'Guardar la foto de un ticket', 'review-receipt-photo'],
    ['Remind me before the food expires', 'Avisarme cuando venza un alimento', 'check-a-food-date'],
    ['My phone locked with a receipt draft','Se bloqueó el teléfono con mi borrador de ticket','finish-receipt-draft'],
    ['coupon expiry','vencimiento del cupón','check-a-coupon']
  ]) {
    for (const phrase of [en,es]) assert.equal(searchIntent(phrase,'en-US').ids[0],key,phrase);
  }
});
