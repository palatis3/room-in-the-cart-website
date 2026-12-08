import {reviewPlanImport} from './list-import.mjs';

const pantry = document.getElementById('despensa-mensual');

if (pantry) {
  const form = pantry.querySelector('form');
  const people = form.querySelector('#mes-personas');
  const days = form.querySelector('#mes-dias');
  const foods = Array.from(form.querySelectorAll('[data-month-food]'));
  const status = form.querySelector('[role="status"]');
  const example = form.querySelector('.fg-month-example');
  const number = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 5 });
  const valid = input => input.validity.valid && Number.isFinite(input.valueAsNumber);

  function update(announce) {
    const complete = form.checkValidity();
    for (const food of foods) {
      const rate = food.querySelector('input');
      const total = food.querySelector('[data-month-total]');
      const printRate = food.querySelector('[data-month-rate-text]');
      printRate.textContent = valid(rate) ? number.format(rate.valueAsNumber) + ' ' + food.dataset.rateUnit : '—';
      if (valid(rate) && valid(people) && valid(days)) {
        const amount = rate.valueAsNumber * people.valueAsNumber * days.valueAsNumber / Number(food.dataset.divisor);
        food.dataset.amount = String(amount);
        const unit = amount === 1 && food.dataset.totalUnit === 'piezas' ? 'pieza' : food.dataset.totalUnit;
        total.textContent = number.format(amount) + ' ' + unit;
      } else {
        total.textContent = '—';
      }
    }
    if (valid(people) && valid(days) && valid(foods[0].querySelector('input'))) {
      example.textContent = foods[0].querySelector('[data-month-rate-text]').textContent + ' de frijol × ' +
        people.value + (people.valueAsNumber === 1 ? ' persona' : ' personas') + ' × ' +
        days.value + (days.valueAsNumber === 1 ? ' día' : ' días') + ' = ' +
        foods[0].querySelector('[data-month-total]').textContent + '.';
    } else {
      example.textContent = '';
    }
    if (announce) {
      status.textContent = complete
        ? 'Cantidades calculadas para ' + people.value + (people.valueAsNumber === 1 ? ' persona' : ' personas') + ' durante ' + days.value + (days.valueAsNumber === 1 ? ' día.' : ' días.')
        : 'Revisa los campos vacíos o fuera de rango para completar la lista.';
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
    const buy = food.dataset.totalUnit === 'piezas' ? Math.ceil(remainder) : remainder;
    const unit = food.dataset.totalUnit === 'piezas' && buy === 1 ? 'pieza' : food.dataset.totalUnit;
    return {buy, unit};
  }
  function reviewShopping() {
    for (const [index, row] of shoppingRows.entries()) {
      const result = purchase(row, foods[index]);
      row.querySelector('[data-month-planned]').textContent = foods[index].querySelector('[data-month-total]').textContent;
      row.querySelector('[data-month-needed]').textContent = result ? number.format(result.buy) + ' ' + result.unit : '—';
    }
  }
  // Keep this Mexican exercise in its own tab when a shopper reads the English explanation.
  const draftKey = 'roominthecart:monthly-pantry:es-MX:v1';
  const fields = new Map([...form.querySelectorAll('input')].map(input => [input.id, input]));
  for (const row of shoppingRows) fields.set('home-' + row.dataset.monthBuy, row.querySelector('input'));
  function rememberPlan() {
    try {
      const values = Object.fromEntries(Array.from(fields, ([key, input]) => [key, input.value]));
      sessionStorage.setItem(draftKey, JSON.stringify({values, reviewing:!shopping.hidden}));
    } catch { /* The worksheet remains usable with storage disabled. */ }
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey));
    if (saved?.values) {
      for (const [key, input] of fields) {
        if (typeof saved.values[key] === 'string') input.value = saved.values[key];
      }
      if (update(true) && saved.reviewing === true) {
        reviewShopping();
        shopping.hidden = false;
      }
    }
  } catch { /* Use the example quantities when no tab draft can be read. */ }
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
    const saved = await reviewPlanImport(lines, 'monthly', 'es-MX', event.submitter);
    if (saved === 'cancelled') return;
    if (saved === 'unchanged') {
      status.textContent = 'No hay cantidades pendientes para pasar a tu lista.';
      status.scrollIntoView({block:'center'});
    } else if (!saved) {
      status.textContent = 'No se pudo guardar la lista. Puedes imprimir las cantidades.';
      status.scrollIntoView({block:'center'});
    } else {
      document.querySelector('[data-monthly-choices] a[href="#worksheet"]').click();
      document.getElementById('worksheet').dispatchEvent(new Event('plan-transfer'));
    }
  });
  form.querySelector('[data-month-print]').addEventListener('click', () => {
    if (!form.reportValidity()) return;
    update(true);
    document.body.dataset.printMonthlyPantry = '';
    window.print();
  });
  window.addEventListener('afterprint', () => { delete document.body.dataset.printMonthlyPantry; });
  document.querySelector('[data-print-guide]')?.addEventListener('click', () => { delete document.body.dataset.printMonthlyPantry; }, { capture: true });
}
