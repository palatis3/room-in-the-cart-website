import test from 'node:test';
import assert from 'node:assert/strict';
import {matchPantryRows,dinnerTortillas} from '../src/assets/weekly-menu-pantry.js';

for (const [locale, name, form, id, unit, wrong, amount] of [
  ['en-US','Black beans','canned','beans','cans','oz',3],
  ['es-MX','Frijoles negros','cooked','frijol','g','latas',300],
]) {
  test('a deliberate bean choice supplies the unit only for compatible amounts in ' + locale, () => {
    const match = (qty, held, beanForm) => matchPantryRows(locale, [
      {id:'personal', edited:true, values:[name,qty,'',held], beanForm},
    ]);
    const plain = match(String(amount),'1',form);
    assert.deepEqual(plain.foods, [[id,amount-1]]);
    assert.equal(plain.reserved[id],1);
    assert.deepEqual(match(amount + ' ' + unit,'1 ' + unit,form),plain);
    for(const row of [match(String(amount),'',''), match(String(amount),'','dry'),
      match(amount+' '+wrong,'',form), match(String(amount),'1 '+wrong,form),
      match(String(amount),String(amount+1),form)]) {
      assert.deepEqual(row.foods,[]);
      assert.equal(row.skipped.length,1);
    }
  });
}

for (const locale of ['en-US','es-MX']) {
  test(locale + ' · unconfirmed tortillas are an offer, never counted as dinner without consent', () => {
    const item = (amount, held='', foodForm='') => ({id:'bag',values:['Tortillas',amount,'Shelf',held],foodForm});
    const plain = item('8',locale === 'en-US' ? '2 for lunch':'2 para el almuerzo');
    assert.deepEqual(dinnerTortillas(locale,[plain]),{id:'bag',available:6,held:2});
    assert.deepEqual(matchPantryRows(locale,[plain]).foods,[]);
    assert.equal(plain.foodForm,'');
    for (const row of [item('0'),item('4','4'),item('3','4'),item('2.5'),item('6 oz'),item('8','2 cups'),
      item('6','','corn'),item('5','','flour'),item('about 4'),{...plain,id:'example-start'}]) {
      assert.equal(dinnerTortillas(locale,[row]),null);
    }
    assert.equal(dinnerTortillas(locale,[plain,{...plain,id:'other'}]),null);
    assert.equal(dinnerTortillas(locale,[plain,{...item('8','','flour'),id:'extra'}]),null);
  });
}
