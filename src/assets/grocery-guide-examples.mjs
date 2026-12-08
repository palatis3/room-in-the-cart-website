const spanish = document.documentElement.lang.startsWith('es');
const t = (en, es) => spanish ? es : en;

const receipt = document.querySelector('[data-receipt-demo]');
if (receipt) {
  receipt.querySelector('[data-receipt-static]').hidden = true;
  receipt.querySelector('[data-receipt-input]').hidden = false;
  const select = receipt.querySelector('select');
  select.addEventListener('change', () => {
    const n = Number(select.value);
    receipt.querySelector('[data-receipt-stored]').textContent =
      n + ' ' + (n === 1 ? t('can', 'lata') : t('cans', 'latas'));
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
  select.addEventListener('change', () => {
    const picked = Number(select.value);
    const short = 3 - picked;
    shop.querySelector('[data-shop-picked]').textContent = String(picked);
    shop.querySelector('[data-shop-short]').textContent = String(short);
    shop.querySelector('[data-shop-next]').textContent = short
      ? t('For the next store: ', 'Para la siguiente tienda: ') + short + ' ' +
        (short === 1 ? t('can', 'lata') : t('cans', 'latas')) + '.'
      : t('You have all three cans.', 'Ya tienes las tres latas.');
  });
}
