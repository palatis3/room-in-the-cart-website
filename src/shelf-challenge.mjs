import { compareOffers, comparisonView, defaultCurrency, examples } from './assets/pack-calculator.mjs';

const copy = {
  'en-US': {
    heading: 'Which pack would you buy?', intro: 'Optional shelf game. Make one pick with sample US prices. Change the quantities or try the next shelf.',
    step: n => 'Shelf ' + n + ' of 3', pack: 'Pack', next: 'Next shelf', finish: 'Review my picks',
    again: 'Play again', receipt: 'Your three shelf picks', chosen: 'Your pick', edit: 'Change these quantities', newTab: 'new tab',
    worked: 'Compare cartons for 6 or 18 eggs', lesson: ['Checkout cost', 'Unit price', 'Leftovers'],
    mixedEggs: 'What if you need 18 eggs?',
  },
  'es-MX': {
    heading: '¿Qué paquete comprarías?', intro: 'Juego opcional. Elige un paquete con estos precios de ejemplo en pesos. Después puedes cambiar las cantidades o seguir jugando.',
    step: n => 'Compra ' + n + ' de 3', pack: 'Paquete', next: 'Siguiente compra', finish: 'Revisar mis elecciones',
    again: 'Volver a jugar', receipt: 'Tus tres elecciones', chosen: 'Elegiste', edit: 'Cambiar estas cantidades', newTab: 'otra pestaña',
    worked: 'Comparar paquetes para 6 o 18 huevos', lesson: ['Total a pagar', 'Precio por unidad', 'Sobrante'],
    mixedEggs: '¿Y si necesitas 18 huevos?',
  },
};

const commonEggs = locale => ({...examples[locale], unit: 'egg', unitA: 'egg', unitB: 'egg', mode: 'whole'});

export function shelfRounds(locale) {
  const es = locale === 'es-MX';
  const t = (en, mx) => es ? mx : en;
  const currency = defaultCurrency[locale];
  const rounds = [
    {
      id: 'eggs', goal: 'checkout', title: t('Eggs for breakfast', 'Huevos para el desayuno'),
      question: t('You need six eggs. Which carton costs less at checkout?', 'Necesitas seis huevos. ¿Con qué paquete pagas menos en caja?'),
      sizes: [t('6 eggs', '6 huevos'), t('12 eggs', '12 huevos')], input: commonEggs(locale),
      explain: v => t(
        'Pack A covers all six eggs for ' + v.A.cost + '. Pack B costs ' + v.B.cost + ' and leaves six eggs for another day.',
        'El paquete A alcanza para los seis huevos y cuesta ' + v.A.cost + '. Con el B pagas ' + v.B.cost + ' y te sobran seis huevos.',
      ),
    },
    {
      id: 'rice', goal: 'rate', title: t('Rice for the pantry', 'Arroz para la despensa'),
      question: t('Which bag has the lower price per ounce?', '¿Qué bolsa cuesta menos por kilo?'),
      sizes: es ? ['500 g', '1 kg'] : ['16 oz', '40 oz'],
      input: es
        ? {need:'1', unit:'kg', unitA:'g', unitB:'kg', sizeA:'500', priceA:'19.00', sizeB:'1', priceB:'32.00', mode:'unit'}
        : {need:'16', unit:'oz', unitA:'oz', unitB:'oz', sizeA:'16', priceA:'1.60', sizeB:'40', priceB:'3.20', mode:'unit'},
      explain: v => t(
        'Divide each price by the ounces in the bag. The 16 oz bag costs ' + v.A.rate + ' per ounce. The 40 oz bag costs ' + v.B.rate + ' per ounce.',
        'Dos bolsas de 500 g hacen un kilo. El paquete A sale en ' + v.A.rate + ' por kilo y el B en ' + v.B.rate + ' por kilo.',
      ),
    },
    {
      id: 'dinner', goal: 'leftover', title: t('Tortillas for taco night', 'Tostadas para la cena'),
      question: t('You need 12 tortillas for dinner. Which size leaves fewer tortillas?', 'La cena lleva 18 tostadas. ¿Con cuál paquete te sobran menos?'),
      sizes: es ? ['18 tostadas', '12 tostadas'] : ['12 tortillas', '8 tortillas'],
      input: {need:es?'18':'12', unit:'piece', unitA:'piece', unitB:'piece', sizeA:es?'18':'12',
        priceA:es?'36.00':'3.60', sizeB:es?'12':'8', priceB:es?'18.00':'1.80', mode:'whole'},
      explain: v => t(
        'One pack A costs ' + v.A.cost + ' and gives you exactly 12 tortillas. Two packs B also cost ' + v.B.cost + ' and give you 16, leaving four.',
        'Un paquete A cuesta ' + v.A.cost + ' y trae las 18 tostadas justas. Dos del B también cuestan ' + v.B.cost + ' y traen 24, así que te sobran seis.',
      ),
    },
  ];
  const priceFormat = new Intl.NumberFormat(locale, {minimumFractionDigits: 2, maximumFractionDigits: 2});
  return rounds.map(round => {
    const result = compareOffers(round.input);
    const view = comparisonView(result, locale, currency);
    let winner = view.winner;
    if (round.goal === 'leftover') {
      const a = result.A.remaining;
      const b = result.B.remaining;
      winner = a.top * b.bottom < b.top * a.bottom ? 'A' : 'B';
    }
    return {
      ...round, winner, explanation: round.explain(view), currency,
      prices: [round.input.priceA, round.input.priceB].map(price => priceFormat.format(Number(price))),
    };
  });
}

export function shelfPresetAnchors(rounds) {
  return rounds.map(round =>
    `<span id="shelf-${round.id}" data-shelf-preset='${JSON.stringify(round.input)}' data-shelf-title="${round.title}"></span>`
  ).join('');
}

export function shelfChallenge(locale, rounds) {
  const c = copy[locale];
  const es = locale === 'es-MX';
  const path = es ? '/es/herramientas/comparar-paquetes/' : '/tools/pack-calculator/';
  const stages = rounds.map((round, i) => {
    const tickets = ['A','B'].map((letter,j) =>
      `<button type="button" class="sc-ticket" data-pick="${letter}" aria-pressed="false"><span class="sc-ticket-top"><span><span class="sc-mark" aria-hidden="true"></span>${c.pack} ${letter}</span><strong>${round.sizes[j]}</strong></span><span class="sc-price"><small>${round.currency}</small> ${round.prices[j]}</span></button>`).join('');
    return `<div class="sc-round" data-round${i ? ' hidden' : ''}>
      <p class="sc-progress" id="sc-step-${i}">${c.step(i+1)}</p>
      <h3 tabindex="-1" aria-describedby="sc-step-${i}">${round.title}</h3>
      <p class="sc-question" id="sc-q-${i}">${round.question}</p>
      <div class="sc-tickets" role="group" aria-labelledby="sc-q-${i}">${tickets}</div>
      <div class="sc-reveal" data-reveal hidden><p><strong>${c.lesson[i]} · ${c.pack} ${round.winner}</strong><br><span data-math>${round.explanation}</span></p>
      <div class="sc-actions"><button type="button" data-next>${i===2?c.finish:c.next} <span aria-hidden="true">→</span></button>
      <a href="${path}#shelf-${round.id}" target="_blank" rel="noopener">${c.edit} <small>(${c.newTab})</small> <span aria-hidden="true">↗</span></a></div></div>
    </div>`;
  }).join('');
  const first = rounds[0];
  const moreEggs = comparisonView(compareOffers({...first.input, need: '18'}), locale, first.currency);
  return `<link rel="stylesheet" href="/assets/shelf-challenge.css"><section id="pack-challenge" class="sc-challenge" aria-labelledby="sc-heading">
    <header><h2 id="sc-heading">${c.heading}</h2><p>${c.intro}</p></header>
    <details data-worked><summary>${c.worked}</summary><h3>${first.question}</h3><p>${first.sizes[0]} · ${first.currency} ${first.prices[0]}<br>${first.sizes[1]} · ${first.currency} ${first.prices[1]}</p><p>${first.explanation}</p><h3>${c.mixedEggs}</h3><p>${moreEggs.summary}</p></details>
    <div data-game hidden>${stages}<div class="sc-receipt" data-receipt hidden><h3 tabindex="-1">${c.receipt}</h3>
    <ul>${rounds.map((r,i)=>`<li><strong>${r.title}</strong><span>${c.chosen} · ${c.pack} <b data-receipt-pick></b></span><span>${c.lesson[i]} · ${c.pack} ${r.winner}</span></li>`).join('')}</ul>
    <button type="button" data-replay>${c.again} <span aria-hidden="true">↺</span></button></div></div>
    <p class="sc-sr" role="status" aria-atomic="true" data-sc-status></p><script type="module" src="/assets/shelf-challenge.mjs"></script></section>`;
}
