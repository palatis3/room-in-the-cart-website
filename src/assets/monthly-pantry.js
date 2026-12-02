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
  form.addEventListener('input', () => update(false));
  form.addEventListener('change', () => update(true));
  form.addEventListener('submit', event => { event.preventDefault(); update(true); });
  form.querySelector('.fg-month-print').addEventListener('click', () => {
    if (!form.reportValidity()) return;
    update(true);
    document.body.dataset.printMonthlyPantry = '';
    window.print();
  });
  window.addEventListener('afterprint', () => { delete document.body.dataset.printMonthlyPantry; });
  document.querySelector('[data-print-guide]')?.addEventListener('click', () => { delete document.body.dataset.printMonthlyPantry; }, { capture: true });
}
