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
  const memory = pantry.querySelector('[data-month-memory]');
  const printHint = pantry.querySelector('[data-print-hint]');
  const planHint = printHint.textContent;

  const totalUnit = (food, amount) => amount === 1 && food.hasAttribute('data-whole-pieces')
    ? t('piece', 'pieza') : food.dataset.totalUnit;

  const shopping = pantry.querySelector('[data-month-shopping-template]').content.firstElementChild.cloneNode(true);
  shopping.hidden = true;
  pantry.querySelector('.month-copy').before(shopping);
  const shoppingRows = [...shopping.querySelectorAll('[data-month-buy]')];
  const count = shopping.querySelector('[data-month-count]');
  const message = shopping.querySelector('[data-month-message]');
  const goTo = target => {
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start', behavior:'instant'});
  };

  function update() {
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
        delete food.dataset.amount;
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
    status.textContent = complete
      ? t('Quantities for ', 'Cantidades para ') + household + t(' over ', ' durante ') + duration + '.'
      : t('Check your household and daily amounts.', 'Revisa los datos de tu hogar y las cantidades diarias.');
    if (!shopping.hidden) reviewShopping();
    return complete;
  }

  function purchase(row, food) {
    const home = row.querySelector('input');
    if (!valid(home) || food.dataset.amount === undefined) return null;
    const remainder = Math.max(0, Number((Number(food.dataset.amount) - home.valueAsNumber).toFixed(5)));
    const buy = food.hasAttribute('data-whole-pieces') ? Math.ceil(remainder) : remainder;
    return {buy, unit:totalUnit(food, buy)};
  }
  function reviewShopping() {
    let needed = 0;
    let incomplete = false;
    for (const [index, row] of shoppingRows.entries()) {
      const result = purchase(row, foods[index]);
      const home = row.querySelector('input');
      row.querySelector('[data-month-stock-print]').textContent = valid(home)
        ? number.format(home.valueAsNumber) + ' ' + totalUnit(foods[index], home.valueAsNumber) : '—';
      row.querySelector('[data-month-planned]').textContent = foods[index].querySelector('[data-month-total]').textContent;
      row.querySelector('[data-month-needed]').textContent = result ? number.format(result.buy) + ' ' + result.unit : '—';
      row.toggleAttribute('data-covered', result?.buy === 0);
      if (result === null) incomplete = true;
      else if (result.buy > 0) needed++;
    }
    count.textContent = incomplete ? t('Check the missing amounts.', 'Revisa las cantidades pendientes.')
      : !needed ? t('You have enough at home.', 'Ya tienes todo en casa.')
      : needed === 1 ? t('1 item to buy', 'Falta 1 producto')
      : t(needed + ' items to buy', 'Faltan ' + needed + ' productos');
  }
  function showReview(open) {
    shopping.hidden = !open;
    printHint.textContent = open
      ? t('Your printout includes daily amounts, stock at home and what to buy.',
          'La impresión incluye las cantidades diarias, lo que tienes en casa y lo que falta comprar.')
      : planHint;
    if (open) reviewShopping();
  }

  // Both language versions of the Mexico worksheet use the same food keys and units.
  const draftKey = 'roominthecart:monthly-pantry:es-MX:v1';
  const fields = new Map([...pantry.querySelectorAll('input')].map(input => [input.id, input]));
  function storageUnavailable() {
    memory.parentElement.dataset.unavailable = '';
    memory.textContent = t('This tab can’t save edits. Print before you leave.', 'No se pueden guardar los cambios. Imprime antes de salir.');
  }
  function rememberPlan() {
    try {
      const values = Object.fromEntries(Array.from(fields, ([key, input]) => [key, input.value]));
      sessionStorage.setItem(draftKey, JSON.stringify({values, reviewing:!shopping.hidden}));
      delete memory.parentElement.dataset.unavailable;
      memory.textContent = t('Changes saved in this tab.', 'Cambios guardados en esta pestaña.');
    } catch { storageUnavailable(); }
  }
  function restorePlan() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(draftKey)); }
    catch { storageUnavailable(); return; }
    memory.textContent = t('Edits save in this tab. Print a copy to keep.', 'Los cambios se guardan en esta pestaña. Imprime una copia para conservarla.');
    if (saved?.values) {
      for (const [key, input] of fields) {
        if (typeof saved.values[key] === 'string') {
          input.value = saved.values[key];
          validate(input);
        }
      }
      update();
      showReview(saved.reviewing === true);
      memory.textContent = t('Plan restored from this tab.', 'Se recuperó el plan de esta pestaña.');
    }
  }
  // Give the same local-language hint inline and in native validation.
  function validate(field) {
    field.setCustomValidity('');
    let hint = '';
    if (!valid(field)) {
      const range = field.min + t(' and ', ' y ') + number.format(Number(field.max));
      const precision = field.step === '0.01' ? 2 : 5;
      hint = field.step === '1'
        ? t('Enter a whole number between ', 'Escribe un número entero entre ') + range + '.'
        : t('Enter a number between ', 'Escribe un número entre ') + range +
          t(' with up to ', ' con hasta ') + precision + t(' decimals.', ' decimales.');
    }
    field.setCustomValidity(hint);
    field.setAttribute('aria-invalid', String(Boolean(hint)));
    document.getElementById(field.id + '-error').textContent = hint;
  }

  restorePlan();
  for (const control of pantry.querySelectorAll('[data-month-edit]')) control.hidden = false;
  pantry.dataset.monthEnhanced = '';
  window.addEventListener('pageshow', event => { if (event.persisted) restorePlan(); });
  pantry.addEventListener('invalid', event => {
    if (event.target.matches('input')) validate(event.target);
  }, true);
  pantry.addEventListener('input', event => {
    if (!event.target.matches('input')) return;
    validate(event.target);
    message.textContent = '';
    if (event.target.form === form) update();
    else reviewShopping();
    rememberPlan();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (update()) goTo(form.querySelector('#month-rates-title'));
  });
  form.querySelector('[data-month-review]').addEventListener('click', () => {
    if (!form.reportValidity() || !update()) return;
    showReview(true);
    rememberPlan();
    goTo(shopping.querySelector('h3'));
  });
  shopping.querySelector('[data-month-adjust]').addEventListener('click', () => goTo(people));
  shopping.addEventListener('submit', async event => {
    event.preventDefault();
    if (shopping.hidden || !form.reportValidity() || !shopping.reportValidity() || !update()) return;
    const lines = [];
    for (const [index, row] of shoppingRows.entries()) {
      const {buy, unit} = purchase(row, foods[index]);
      if (buy > 0) lines.push({id:row.dataset.monthBuy, name:row.querySelector('th').textContent, quantity:buy + ' ' + unit});
    }
    const saved = await reviewPlanImport(lines, 'monthly', locale, event.submitter);
    if (saved === 'cancelled') return;
    if (saved === 'unchanged') {
      message.textContent = t('Nothing left to add to your list.', 'No hay cantidades pendientes para pasar a tu lista.');
    } else if (!saved) {
      message.textContent = t('Could not save your list. You can print the quantities.', 'No se pudo guardar la lista. Puedes imprimir las cantidades.');
    } else {
      document.querySelector('[data-monthly-choices] a[href="#worksheet"]').click();
      document.getElementById('worksheet').dispatchEvent(new Event('plan-transfer'));
      return;
    }
    message.scrollIntoView({block:'nearest'});
  });
  pantry.querySelector('[data-month-print]').addEventListener('click', () => {
    if (!form.reportValidity() || (!shopping.hidden && !shopping.reportValidity())) return;
    update();
    document.body.dataset.printMonthlyPantry = '';
    window.print();
  });
  window.addEventListener('afterprint', () => { delete document.body.dataset.printMonthlyPantry; });
  document.querySelector('[data-print-guide]')?.addEventListener('click', () => { delete document.body.dataset.printMonthlyPantry; }, { capture: true });
}
