import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {searchIntent} from '../src/assets/feature-library-search.js';

const read = path => readFile(new URL('../' + path,import.meta.url),'utf8');

test('both Help articles and the website share one small, transparent return asset and placement rule',async () => {
  const bytes = await readFile(new URL('../src/media/pear-up.webp',import.meta.url));
  assert.deepEqual(await readFile(new URL('../help-site/public/pear-up.webp',import.meta.url)),bytes);
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X');
  assert.ok(bytes[20] & 0x10,'transparent background');
  assert.ok(bytes.length <= 7500,'keep the pear under 7.5 KB');
  const source = await read('src/assets/site.js');
  const placement = source.match(/function placeReturnPear\(\) \{[\s\S]*?\n\}\nplaceReturnPear\(\);/)[0];
  for (const topic of ['privacy','support']) {
    const html = await read('help-site/public/'+topic+'/index.html');
    assert.ok(html.includes(placement),'Run node tools/sync-return-pear.mjs');
    assert.equal(html.match(/src="\/pear-up.webp"/g).length,2);
  }
});

for (const [locale,es] of [['en-US',false],['es-MX',true]]) {
  test(locale + ' · distinguish a printable worksheet, phone lists, meal prep and the weekly planner', () => {
    for (const [en,mx,task,fragment] of [
      ['Freezer inventory sheet','Inventario del congelador','pantry','freezer-sheet'],
      ['kitchen inventory list printable','cómo hacer un inventario de alimentos','pantry','worksheet'],
      ['Shopping list for two adults','Lista del mandado','list'],
      ['free printable grocery list by aisle','lista de despensa para imprimir','list'],
      ['How do I make a grocery list on my iPhone?','¿Cómo hacer una lista de compras en iPhone?','shopping','shop-route'],
      ['Family grocery list app','Cómo compartir una lista del mandado','shared'],
      ['meal prep shopping list','comida para toda la semana','batch'],
      ['leftover shredded chicken','recetas con sobras de pollo','batch','pollo-deshebrado'],
      ['meal prep for two','meal prep para dos','batch','prep-two'],
      ['how much should I spend on groceries for two?','cuánto gastar en despensa para dos personas','period','budget-for-two'],
      ['weekly meal planner with shopping list for two','menú para la semana con lista de compras','meals','weekly-menu'],
      ['meal planning for two adults','cómo organizar el menú de la semana','meals','weekly-menu'],
      ['What to make with pantry ingredients','Qué hacer de comer con lo que tengo','meals'],
      ['how to scale a recipe for more servings','cómo reducir una receta a la mitad','scaler'],
    ]) {
      const query = es ? mx : en;
      const answer = searchIntent(query,locale);
      assert.equal(answer.ids[0],'task-'+task,query);
      assert.ok(answer.action,query);
      if (fragment) assert.equal(answer.fragment,fragment,query);
      assert.ok(!answer.foods?.length,'search must not invent pantry stock');
    }
  });

  test(locale + ' · a price per unit, an upcoming total, the week and a previous price are different decisions', () => {
    for (const [en,mx,task] of [
      ['Is buying in bulk cheaper?','¿Conviene comprar el paquete grande?','calculator'],
      ['how to calculate price per 100g','¿Cómo calculo el precio por litro?','calculator'],
      ['estimate grocery cost before shopping','lista de compras con precios','estimate'],
      ['online grocery list with prices','lista del mandado con precios','estimate'],
      ['keep track of grocery spending','cómo llevar el control de gastos de comida','period'],
      ['grocery store price book','historial de precios del súper','pricebook'],
      ['subscription price','precio de la suscripción','free'],
    ]) {
      const query = es ? mx : en;
      assert.equal(searchIntent(query,locale).ids[0],'task-'+task,query);
    }
    for (const query of ['bulk email','precio del dólar','buy a freezer','lista del mandado perdida','recetas con pollo crudo']) {
      const result = searchIntent(query,locale);
      assert.ok(!['print','inventory','weeklyBudget','prep','packs'].includes(result.action),query);
    }
  });
}
