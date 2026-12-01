import { copyFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { comparePacks, copy, example, formatComparison, units } from './assets/pack-calculator.mjs';

export function packCalculator(locale) {
  const content = copy[locale];
  if (!content) throw new Error('Unsupported calculator locale: ' + locale);
  const output = formatComparison(comparePacks(example), locale, 'piece');
  const field = (key, label) => `<div class="pack-field">
    <label for="pack-${key}">${label}</label>
    <input type="text" inputmode="decimal" id="pack-${key}" value="${example[key]}" required aria-describedby="pack-${key}-error">
    <span id="pack-${key}-error" class="pack-error"></span>
  </div>`;
  const options = units.map((unit, index) => `<option value="${unit}">${content.units[index]}</option>`).join('');
  const pricedLabel = label => `${label} (<span data-currency-code>USD</span>)`;
  const currencies = Object.entries(content.currencies).map(([code, name]) => `<option value="${code}">${name}</option>`).join('');
  const offers = ['A', 'B'];
  return `<section class="pack-calculator" data-locale="${locale}" id="pack-calculator" aria-labelledby="pack-heading">
    <h2 id="pack-heading">${content.heading}</h2>
    <p data-example>${content.example}</p>
    <form autocomplete="off" novalidate hidden>
      <p id="pack-instructions">${content.instruction}</p>
      <div class="pack-field"><label for="pack-currency">${content.currency}</label><select id="pack-currency" aria-describedby="pack-instructions">${currencies}</select></div>
      <div class="pack-need">
        ${field('need', content.need)}
        <div class="pack-field"><label for="pack-unit">${content.unit}</label><select id="pack-unit">${options}</select></div>
      </div>
      <div class="pack-options">
        ${offers.map(id => `<fieldset><legend>${content.pack} ${id}</legend>
          ${field('size' + id, content.size)}
          ${field('price' + id, pricedLabel(content.price))}
        </fieldset>`).join('')}
      </div>
      <button type="submit">${content.compare}</button>
    </form>
    <p data-status role="status" aria-atomic="true">${output.summary}</p>
    <table role="table">
      <caption>${content.caption}</caption>
      <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">${content.pack}</th><th role="columnheader" scope="col">${content.packs}</th><th role="columnheader" scope="col">${pricedLabel(content.cost)}</th><th role="columnheader" scope="col">${content.left}</th></tr></thead>
      <tbody role="rowgroup">${offers.map(id => `<tr role="row" data-offer="${id}"><th role="rowheader" scope="row">${content.pack} ${id}</th>
        ${[content.packs, pricedLabel(content.cost), content.left].map((label, index) => `<td role="cell"><span class="pack-cell-label" aria-hidden="true">${label}</span><span data-value>${output[id][index]}</span></td>`).join('')}
      </tr>`).join('')}</tbody>
    </table>
    <p>${content.onPhone}</p>
    <script type="module" src="/assets/pack-calculator.mjs"></script>
  </section>`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = packCalculator(process.argv[2]);
  const destination = new URL('../dist/assets/', import.meta.url);
  await mkdir(destination, { recursive: true });
  for (const file of ['pack-calculator.mjs', 'pack-calculator.css']) {
    await copyFile(new URL('./assets/' + file, import.meta.url), new URL(file, destination));
  }
  process.stdout.write(html);
}
