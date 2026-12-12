import { readFileSync } from 'node:fs';
import { copyFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { shelfChallenge, shelfPresetAnchors, shelfRounds } from './shelf-challenge.mjs';
import {
  compareOffers,
  comparisonView,
  compatibleUnits,
  copy,
  examples,
  riceInputs,
  defaultCurrency,
  units,
} from './assets/pack-calculator.mjs';

const bookPacks = JSON.parse(readFileSync(new URL('./price_book_packs.json', import.meta.url), 'utf8'));

function priceBookExamples(locale, currency) {
  const { unit, sizes, cents } = bookPacks[locale];
  return [1, 4].map(count => {
    const need = String(sizes[0] * count);
    const preset = {
      unit, unitA: unit, unitB: unit, mode: 'whole', need,
      sizeA: String(sizes[0]), priceA: (cents[0] / 100).toFixed(2),
      sizeB: String(sizes[1]), priceB: (cents[1] / 100).toFixed(2),
    };
    const title = locale === 'es-MX' ? need + ' g de tortillas' : need + ' tortillas';
    const result = comparisonView(compareOffers(preset), locale, currency);
    return `<span id="price-book-${count}" data-book-pack data-shelf-preset='${JSON.stringify(preset)}' data-shelf-title="${title}"></span><noscript><p class="pc-guide-example"><strong>${title}.</strong> ${result.summary} ${result.detail}</p></noscript>`;
  }).join('');
}

export function packCalculator(locale) {
  const c = copy[locale];
  if (!c) throw new Error('Unsupported calculator locale: ' + locale);
  const currency = defaultCurrency[locale];
  const isRice = locale === 'es-MX';
  const inputs = isRice ? riceInputs(currency) : { ...examples[locale], unit: 'egg', unitA: 'egg', unitB: 'egg' };
  const shelves = shelfRounds(locale);
  const tortillaPack = {
    unit: 'piece', unitA: 'piece', unitB: 'piece', mode: 'whole', need: '14',
    sizeA: '10', priceA: isRice ? '20.00' : '2.25', sizeB: '16', priceB: isRice ? '36.00' : '4.00',
  };
  const tortillaTitle = isRice ? '14 tortillas para la semana' : '14 tortillas for the week';
  const tortillaResult = comparisonView(compareOffers(tortillaPack), locale, currency);
  const result = comparisonView(compareOffers(inputs), locale, currency);
  const currencyLabel = '<span data-currency-code>' + currency + '</span>';
  function control(key, label, element) {
    return `<div class="pc-field"><label for="pack-${key}">${label}</label>${element}<span class="pc-error" id="pack-${key}-error"></span></div>`;
  }
  function number(key, label) {
    return control(
      key,
      label,
      `<input name="${key}" id="pack-${key}" type="text" inputmode="decimal" required value="${inputs[key]}" aria-describedby="pack-${key}-error">`,
    );
  }
  function select(key, label, options) {
    return control(
      key,
      label,
      `<select name="${key}" id="pack-${key}" aria-describedby="pack-${key}-error">${options}</select>`,
    );
  }
  const unitOptions = (list, selected) =>
    list.map((u) => `<option value="${u}"${u === selected ? ' selected' : ''}>${c.units[units.indexOf(u)]}</option>`).join('');
  const currencyOptions = Object.entries(c.currencies)
    .map(
      ([code, label]) => `<option value="${code}"${code === currency ? ' selected' : ''}>${label}</option>`,
    )
    .join('');
  const rateLabel = `<span data-rate-label>${result.rateLabel}</span>`;
  const cols = [
    ['cost', c.amount],
    ['rate', rateLabel],
    ['packs', c.packs],
    ['left', c.left],
  ];
  const onlyWhole = (key) => (key === 'rate' ? '' : ' data-whole');
  return `<section class="pack-calculator" id="pack-calculator" data-locale="${locale}" aria-labelledby="pack-heading">
    <header class="pc-heading"><span id="shopping-tortillas" data-shelf-preset='${JSON.stringify(tortillaPack)}' data-shelf-title="${tortillaTitle}"></span><noscript><p class="pc-guide-example"><strong>${tortillaTitle}.</strong> ${tortillaResult.summary} ${tortillaResult.detail}</p></noscript>${priceBookExamples(locale, currency)}${shelfPresetAnchors(shelves)}<div class="pc-heading-line"><h2 id="pack-heading">${c.heading}</h2><a href="#pack-challenge">${isRice ? 'Probar el reto' : 'Try the challenge'} ↓</a></div><button type="button" data-pack-restore hidden>${c.restoreLast}</button><p data-example>${isRice ? c.riceExample : c.example}</p>
    <div data-book-example hidden>
      <p>${isRice ? 'En este ejemplo solo comparamos tortillas. A es el Parque y B es el Olmo. Tu comparación guardada no cambia.' : 'This example compares just the tortillas. A is Park and B is Elm. Your saved comparison stays the same.'}</p>
      <button type="button" data-book-own>${isRice ? 'Usar mis precios' : 'Use my own prices'}</button>
    </div></header>
    <noscript><p>${c.fallback}</p></noscript>
    <div class="pc-work">
    <div class="pc-result-summary" role="status" aria-atomic="true" tabindex="-1"><p class="pc-metric" data-pack-metric><span data-metric-label>${result.metricLabel}</span><strong data-metric-value>${result.metric}</strong></p>
      <p class="pc-rate-summary" data-rate-summary><span>${c.bestRate}</span> <strong data-best-rate>${result.bestRate}</strong></p>
      <p data-status>${result.summary}</p><p data-pack-quantities>${result.quantities}</p>
      <p data-mix-scope hidden>${isRice ? 'Para combinar, compra los dos tamaños en la misma tienda.' : 'This mix assumes you can buy both sizes at one store.'}</p>
      <a class="pc-trip-link" data-trip-compare hidden href="${c.tripPath}#ss-inputs">${c.compareTrip}</a>
      <p data-checkout-math${result.checkoutMath ? '' : ' hidden'}>${result.checkoutMath ?? ''}</p></div>
    <form inert novalidate autocomplete="off">
      <div class="pc-offers">${['A', 'B'].map((id) => `<fieldset class="pc-offer"><legend>${c.pack} ${id}</legend>
        ${number('price' + id, c.price + ' (' + currencyLabel + ')')}
        <div class="pc-offer-quantity">${number('size' + id, c.size)}${select('unit' + id, c.sizeUnit, unitOptions(compatibleUnits(inputs.unit), inputs['unit' + id]))}</div>
      </fieldset>`).join('')}</div>
      <div class="pc-controls">
        ${select('currency', c.currency, currencyOptions)}
        ${select('unit', c.common, unitOptions(units, inputs.unit))}
        <div data-whole class="pc-need-quantity">${number('need', c.need)}${select('needUnit', c.needUnit, unitOptions(compatibleUnits(inputs.unit), inputs.needUnit ?? inputs.unit))}</div>
      </div>
      <fieldset class="pc-mode"><legend>${c.mode}</legend><div class="pc-mode-options">
        ${['whole', 'unit'].map((m) => `<label><input id="pack-mode-${m}" type="radio" name="mode" value="${m}"${m === 'whole' ? ' checked' : ''}><span>${m === 'whole' ? c.whole : c.unitMode}</span></label>`).join('')}
      </div><p data-mode-help>${c.modes.whole}</p></fieldset>
      <button type="submit" class="pc-submit">${c.compare}<span aria-hidden="true"> →</span></button>
      <fieldset class="pc-samples"><legend>${c.tryExamples}</legend>
        <div class="pc-presets" data-presets>${[6, 12, 18].map((n) => `<button type="button" data-need="${n}" aria-pressed="${!isRice && n === 6}">${c.preset(n)}</button>`).join('')}
          <button type="button" data-sample="rice" aria-pressed="${isRice}">${c.riceButton}</button>
          <button type="button" data-sample="unit-price" aria-pressed="false">${c.unitPriceButton}</button></div>
      </fieldset>
      <p class="pc-division" data-division${result.division ? '' : ' hidden'}>${result.division ?? ''}</p>
    </form>
    <div class="pc-outcome" data-pack-results><p data-result-detail>${result.detail}</p><table role="table">
      <caption data-comparison-caption>${c.caption}</caption>
      <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">${c.pack}</th>
        ${cols.map(([key, label]) => `<th scope="col" role="columnheader"${onlyWhole(key)}>${label}</th>`).join('')}
      </tr></thead>
      <tbody role="rowgroup">${['A', 'B']
        .map(
          (
            id,
          ) => `<tr role="row" data-offer="${id}" data-winner="${result.winner === id}"><th scope="row" role="rowheader" data-value="label">${result[id].label}</th>
        ${cols.map(([key, label]) => `<td role="cell"${onlyWhole(key)}><span class="pc-cell-label" aria-hidden="true">${label}</span><span data-value="${key}">${result[id][key]}</span></td>`).join('')}
      </tr>`,
        )
        .join('')}</tbody>
    </table>
      <a class="pc-trip-link pc-price-check" data-trip-outcome hidden href="${c.tripPath}#ss-inputs">${c.tripTotals}</a>
      <div class="pc-transfer" data-pack-transfer hidden>
        <div class="pc-field"><label for="pack-item-name">${c.productName}</label><input id="pack-item-name" maxlength="100" type="text" autocomplete="off"></div>
        <div data-transfer-actions></div><p role="status" data-transfer-note></p>
      </div>
    </div></div>
    <footer class="pc-footer"><p>${c.scope}</p><button type="button" data-pack-print hidden>${c.print}</button></footer>
    <p data-pack-counts-note class="pc-counts-note" hidden>${locale === 'es-MX'
      ? 'Contamos cuántas veces se abre la calculadora y se confirma una comparación en cada idioma. Tus precios y cantidades se quedan en este dispositivo.'
      : 'We count calculator loads and confirmed comparisons by language. Your prices and quantities stay on this device.'}</p>
    <details class="pc-explanation" id="pack-rate"><summary>${c.rateQuestion}</summary><p>${c.rateAnswer}</p>
    <a href="${isRice ? 'https://bibliotecadelconsumidor.profeco.gob.mx/media/revistas/RC-333%20Noviembre%202004.pdf#page=46' : 'https://nvlpubs.nist.gov/nistpubs/SpecialPublications/1181e2025/NIST.SP.1181e2025.html'}">${isRice ? 'Cómo comparar el precio por unidad de medida · Profeco (PDF)' : 'How to compare equal units · NIST Unit Pricing Guide'}</a></details>
    <details class="pc-more" id="measure-price"><summary>${c.volumeQuestion}</summary><p>${c.volumeAnswer}</p></details>
    <details class="pc-more" id="buy-bigger"><summary>${c.bulkQuestion}</summary><p>${c.bulkAnswer}</p></details>
    <script type="module" src="/assets/pack-calculator.mjs"></script>
  </section>${shelfChallenge(locale, shelves)}`;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const output = packCalculator(process.argv[2]);
  const assets = new URL('../dist/assets/', import.meta.url);
  await mkdir(assets, { recursive: true });
  for (const filename of ['pack-calculator.mjs', 'pack-estimate-transfer.mjs', 'pack-amounts.mjs', 'worksheet-quantity.mjs', 'shopping-drafts.mjs', 'shopping-prices.mjs', 'grocery-aisles.mjs', 'pack-usage.mjs', 'pack-calculator.css', 'shelf-challenge.mjs', 'shelf-challenge.css']) {
    await copyFile(new URL('./assets/' + filename, import.meta.url), new URL(filename, assets));
  }
  process.stdout.write(output);
}
