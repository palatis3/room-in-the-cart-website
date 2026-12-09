import test from 'node:test';
import assert from 'node:assert/strict';
import {matchPantryRows} from '../src/assets/weekly-menu-pantry.js';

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
