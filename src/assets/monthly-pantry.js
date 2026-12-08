import {reviewPlanImport} from './list-import.mjs';

const pantry = document.querySelector('[data-month-planner]');

if (pantry) {
  const form = pantry.querySelector('form');
  const people = form.querySelector('#mes-personas');
  const days = form.querySelector('#mes-dias');
  const foods = Array.from(form.querySelectorAll('[data-month-food]'));
  const status = form.querySelector('[role="status"]');
  const example = form.querySelector('.fg-month-example');
  const locale = document.documentElement.lang;
  const t = (en, es) => locale === 'es-MX' ? es : en;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 5 });
  const valid = input => input.validity.valid && Number.isFinite(input.valueAsNumber);

  const totalUnit = (food, amount) => amount === 1 && food.hasAttribute('data-whole-pieces')
    ? t('piece', 'pieza') : food.dataset.totalUnit;

  function update(announce) {
    const complete = [...form.querySelectorAll('input')].every(valid);
    for (const food of foods) {
      const rate = food.querySelector('input');
      const total = food.querySelector('[data-month-total]');
      const printRate = food.querySelector('[data-month-rate-text]');
      printRate.textContent = valid(rate) ? number.format(rate.valueAsNumber) + ' ' + food.dataset.rateUnit : '—';
      if (valid(rate) && valid(people) && valid(days)) {
        const amount = rate.valueAsNumber * people.valueAsNumber * days.valueAsNumber / Number(food.dataset.divisor);
        food.dataset.amount = String(amount);
        total.textContent = number.format(amount) + ' ' + totalUnit(food, amount);
      } else {
        total.textContent = '—';
      }
    }
    const household = people.value + (people.valueAsNumber === 1 ? t(' person', ' persona') : t(' people', ' personas'));
    const duration = days.value + (days.valueAsNumber === 1 ? t(' day', ' día') : t(' days', ' días'));
    if (valid(people) && valid(days) && valid(foods[0].querySelector('input'))) {
      example.textContent = foods[0].querySelector('[data-month-rate-text]').textContent + t(' of dry beans × ', ' de frijol × ') +
        household + ' × ' + duration + ' = ' + foods[0].querySelector('[data-month-total]').textContent + '.';
    } else {
      example.textContent = '';
    }
    if (announce) {
      status.textContent = complete
        ? t('Quantities for ', 'Cantidades calculadas para ') + household + t(' over ', ' durante ') + duration + '.'
        : t('Check the blank or out-of-range fields to finish the list.', 'Revisa los campos vacíos o fuera de rango para completar la lista.');
    }
    return complete;
  }

  for (const control of pantry.querySelectorAll('[data-month-edit]')) control.hidden = false;
  pantry.dataset.monthEnhanced = '';
  const shopping = pantry.querySelector('[data-month-shopping-template]').content.firstElementChild.cloneNode(true);
  shopping.hidden = true;
  pantry.append(shopping);
  const shoppingRows = [...shopping.querySelectorAll('[data-month-buy]')];
  function purchase(row, food) {
    const home = row.querySelector('input');
    if (!valid(home)) return null;
    const remainder = Math.max(0, Number((Number(food.dataset.amount) - home.valueAsNumber).toFixed(5)));
    const buy = food.hasAttribute('data-whole-pieces') ? Math.ceil(remainder) : remainder;
    return {buy, unit:totalUnit(food, buy)};
  }
  function reviewShopping() {
    for (const [index, row] of shoppingRows.entries()) {
      const result = purchase(row, foods[index]);
      const home = row.querySelector('input');
      row.querySelector('[data-month-stock-print]').textContent = valid(home)
        ? number.format(home.valueAsNumber) + ' ' + totalUnit(foods[index], home.valueAsNumber) : '—';
      row.querySelector('[data-month-planned]').textContent = foods[index].querySelector('[data-month-total]').textContent;
      row.querySelector('[data-month-needed]').textContent = result ? number.format(result.buy) + ' ' + result.unit : '—';
    }
  }
  // Both language versions of the Mexico worksheet use the same food keys and units.
  const draftKey = 'roominthecart:monthly-pantry:es-MX:v1';
  const fields = new Map([...form.querySelectorAll('input')].map(input => [input.id, input]));
  for (const row of shoppingRows) fields.set('home-' + row.dataset.monthBuy, row.querySelector('input'));
  function rememberPlan() {
    try {
      const values = Object.fromEntries(Array.from(fields, ([key, input]) => [key, input.value]));
      sessionStorage.setItem(draftKey, JSON.stringify({values, reviewing:!shopping.hidden}));
    } catch { /* The worksheet remains usable with storage disabled. */ }
  }
  function restorePlan() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(draftKey)); }
    catch { return; }
    if (saved?.values) {
      for (const [key, input] of fields) {
        if (typeof saved.values[key] === 'string') {
          input.setCustomValidity('');
          input.value = saved.values[key];
        }
      }
      shopping.hidden = !update(true) || saved.reviewing !== true;
      if (!shopping.hidden) reviewShopping();
    }
  }
  restorePlan();
  window.addEventListener('pageshow', event => { if (event.persisted) restorePlan(); });
  // Native validation normally follows browser preferences. Use the worksheet language.
  pantry.addEventListener('input', event => {
    if (event.target.matches('input')) event.target.setCustomValidity('');
  }, true);
  pantry.addEventListener('invalid', event => {
    const field = event.target;
    if (!field.matches('input')) return;
    const whole = field.step === '1';
    const range = field.min + t(' and ', ' y ') + field.max;
    const message = whole
      ? t('Enter a whole number between ', 'Escribe un número entero entre ') + range + '.'
      : t('Enter a number between ', 'Escribe un número entre ') + range + t(' in increments of ', ' en incrementos de ') + field.step + '.';
    field.setCustomValidity(message);
    status.textContent = message;
  }, true);
  pantry.addEventListener('input', rememberPlan);
  shopping.addEventListener('input', reviewShopping);
  form.addEventListener('input', () => { shopping.hidden = true; update(false); });
  form.addEventListener('change', () => update(true));
  form.addEventListener('submit', event => { event.preventDefault(); update(true); });
  form.querySelector('[data-month-review]').addEventListener('click', () => {
    if (!form.reportValidity() || !update(false)) return;
    reviewShopping();
    shopping.hidden = false;
    rememberPlan();
    shopping.querySelector('h3').focus();
  });
  shopping.addEventListener('submit', async event => {
    event.preventDefault();
    if (shopping.hidden || !shopping.reportValidity()) return;
    const lines = [];
    for (const [index, row] of shoppingRows.entries()) {
      const {buy, unit} = purchase(row, foods[index]);
      if (buy > 0) lines.push({id:row.dataset.monthBuy, name:row.querySelector('th').textContent, quantity:buy + ' ' + unit});
    }
    const saved = await reviewPlanImport(lines, 'monthly', locale, event.submitter);
    if (saved === 'cancelled') return;
    if (saved === 'unchanged') {
      status.textContent = t('Nothing left to add to your list.', 'No hay cantidades pendientes para pasar a tu lista.');
      status.scrollIntoView({block:'center'});
    } else if (!saved) {
      status.textContent = t('Could not save your list. You can print the quantities.', 'No se pudo guardar la lista. Puedes imprimir las cantidades.');
      status.scrollIntoView({block:'center'});
    } else {
      document.querySelector('[data-monthly-choices] a[href="#worksheet"]').click();
      document.getElementById('worksheet').dispatchEvent(new Event('plan-transfer'));
    }
  });
  form.querySelector('[data-month-print]').addEventListener('click', () => {
    if (!form.reportValidity() || (!shopping.hidden && !shopping.reportValidity())) return;
    update(true);
    document.body.dataset.printMonthlyPantry = '';
    window.print();
  });
  window.addEventListener('afterprint', () => { delete document.body.dataset.printMonthlyPantry; });
  document.querySelector('[data-print-guide]')?.addEventListener('click', () => { delete document.body.dataset.printMonthlyPantry; }, { capture: true });
}
