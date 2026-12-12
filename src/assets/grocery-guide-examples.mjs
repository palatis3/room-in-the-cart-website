const spanish = document.documentElement.lang.startsWith('es');
const t = (en, es) => spanish ? es : en;

const receipt = document.querySelector('[data-receipt-demo]');
if (receipt) {
  const cans = receipt.querySelector('#receipt-cans');
  const eaten = receipt.querySelector('#receipt-eaten');
  const fee = receipt.querySelector('#receipt-fee');
  const beansResult = receipt.querySelector('[data-receipt-stored]');
  const avocadoResult = receipt.querySelector('[data-avocados-stored]');
  const feeResult = receipt.querySelector('[data-fee-result]');
  const message = receipt.querySelector('[data-receipt-message]');

  function updateAmounts() {
    if (fee.value === 'receipt') {
      fee.removeAttribute('aria-invalid');
      fee.removeAttribute('aria-describedby');
    }
    const beans = Number(cans.value);
    const avocados = 4 - Number(eaten.value);
    beansResult.textContent = beans + ' ' + (beans === 1 ? t('can', 'lata') : t('cans', 'latas'));
    avocadoResult.textContent = avocados + ' ' + (avocados === 1 ? t('avocado', 'aguacate') : t('avocados', 'aguacates'));
    feeResult.textContent = fee.value === 'pantry'
      ? t('A fee is a charge. Keep it on the receipt.', 'Es un cobro. Déjalo en el ticket.')
      : t('No food to add', 'No hay alimento que guardar');
    if (!fee.hasAttribute('aria-invalid')) message.textContent = '';
  }

  receipt.querySelectorAll('[data-receipt-static]').forEach(element => { element.hidden = true; });
  receipt.querySelectorAll('[data-receipt-input]').forEach(element => { element.hidden = false; });
  receipt.addEventListener('change', updateAmounts);
  updateAmounts();
  receipt.querySelector('[data-receipt-confirm]').addEventListener('click', () => {
    if (fee.value !== 'receipt') {
      message.textContent = t('Keep the bag fee on the receipt only, then check your amounts.', 'Deja el cargo por bolsa solo en el ticket y vuelve a revisar las cantidades.');
      fee.setAttribute('aria-invalid','true');
      fee.setAttribute('aria-describedby', message.id);
      fee.focus({preventScroll:true});
      fee.scrollIntoView({block:'center',behavior:'instant'});
      return;
    }
    message.textContent = t(
      `For this pantry: ${beansResult.textContent} of beans and ${avocadoResult.textContent}.`,
      `Para esta despensa: ${beansResult.textContent} de frijoles y ${avocadoResult.textContent}.`
    );
    message.focus({preventScroll:true});
    message.scrollIntoView({block:'center',behavior:'instant'});
  });
}

const food = document.querySelector('[data-food-demo]');
if (food) {
  const button = food.querySelector('[data-food-use]');
  const start = button.textContent;
  const total = food.querySelector('[data-food-total]');
  const free = food.querySelector('[data-food-free]');
  const message = food.querySelector('[data-food-message]');
  let used = false;
  function update() {
    total.textContent = used ? '6' : '8';
    free.textContent = used ? '4' : '6';
    button.textContent = used ? t('Start again with eight', 'Volver a empezar con ocho') : start;
  }
  update();
  button.hidden = false;
  button.addEventListener('click', () => {
    used = !used;
    update();
    message.textContent = used
      ? t('Four tortillas are free for dinner.', 'Quedan cuatro tortillas para cenar.')
      : t('Six tortillas are free for dinner.', 'Quedan seis tortillas para cenar.');
  });
}

const shop = document.querySelector('[data-shopping-demo]');
if (shop) {
  const select = shop.querySelector('select');
  shop.querySelector('[data-shop-input]').hidden = false;
  const instruction = document.querySelector('[data-shop-instruction]');
  const instructions = [
    t('Leave the beans unchecked. All three cans stay on the list for your next stop.', 'Deja los frijoles sin marcar. Las tres latas quedan pendientes para la siguiente tienda.'),
    t('Open Black beans, tap “Pick part” and enter one can. Two cans stay on the list for your next stop.', 'Abre Frijoles negros, toca «Agregar una parte» y anota una lata. Quedan dos pendientes para la siguiente tienda.'),
    instruction.textContent,
    t('Check off the beans. You have all three cans and can move on to the next item.', 'Marca los frijoles con la palomita. Ya llevas las tres latas y puedes pasar al siguiente producto.'),
  ];
  function updateShop() {
    const picked = Number(select.value);
    const short = 3 - picked;
    instruction.textContent = instructions[picked];
    shop.querySelector('[data-shop-picked]').textContent = String(picked);
    shop.querySelector('[data-shop-short]').textContent = String(short);
    shop.querySelector('[data-shop-next]').textContent = short
      ? t('For the next store: ', 'Para la siguiente tienda: ') + short + ' ' +
        (short === 1 ? t('can', 'lata') : t('cans', 'latas')) + '.'
      : t('You have all three cans.', 'Ya tienes las tres latas.');
  }
  select.addEventListener('change', () => {
    updateShop();
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      const remaining = shop.querySelector('[data-shop-short]').parentElement;
      remaining.animate([{ backgroundColor: '#dce9b4' }, { backgroundColor: getComputedStyle(remaining).backgroundColor }], { duration: 260 });
    }
  });
  updateShop();
}
