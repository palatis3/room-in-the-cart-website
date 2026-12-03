import assert from 'node:assert/strict';
import test from 'node:test';
import { compareOffers, comparisonView } from '../src/assets/pack-calculator.mjs';
import { shelfChallenge, shelfRounds } from '../src/shelf-challenge.mjs';

for (const [locale,currency,eggTotal,riceRates,tiedCents,remainder] of [
  ['en-US','USD',240n, ['0.10','0.08'],360n,4n],
  ['es-MX','MXN',3200n, ['38.00','32.00'],3600n,6n],
]) {
  test('three ' + locale + ' shelves teach the verified checkout, rate and leftover decisions', () => {
    const rounds = shelfRounds(locale);
    const [eggs,rice,dinner] = rounds.map(round => compareOffers(round.input));
    assert.deepEqual(rounds.map(round => round.winner), ['A','B','A']);
    assert.equal(eggs.A.packs,1n);
    assert.equal(eggs.A.cents,eggTotal);
    assert.ok(eggs.A.cents < eggs.B.cents);
    assert.equal(eggs.B.remaining.top, 6n * eggs.B.remaining.bottom);
    const rates = comparisonView(rice, locale, currency);
    assert.equal(rates.A.rate,currency+'\u00a0'+riceRates[0]);
    assert.equal(rates.B.rate,currency+'\u00a0'+riceRates[1]);
    assert.ok(rice.A.price < rice.B.price);
    assert.equal(dinner.A.cents,tiedCents);
    assert.equal(dinner.B.cents,tiedCents);
    assert.equal(dinner.A.remaining.top,0n);
    assert.equal(dinner.B.remaining.top,remainder * dinner.B.remaining.bottom);
    assert.equal(dinner.B.packs,2n);
    const worked = shelfChallenge(locale, rounds).split('<div data-game')[0];
    assert.match(worked, /18 (eggs|huevos)/);
    assert.ok(worked.includes(currency + '\u00a0' + (locale === 'en-US' ? '6.00' : '80.00')));
  });
}
