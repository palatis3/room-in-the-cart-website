const worksheet = document.getElementById('worksheet');
if (worksheet) {
  const template = worksheet.querySelector('[data-sheet-template]');
  const addButton = worksheet.querySelector('[data-add-line]');
  const rows = worksheet.querySelector('tbody');
  function updatePrintValue(field) {
    field.nextElementSibling.textContent = field.value;
  }
  function updatePrintSheet() {
    for (const field of rows.querySelectorAll('input[type="text"]')) updatePrintValue(field);
  }
  updatePrintSheet();
  worksheet.dataset.printValues = '';
  rows.addEventListener('input', event => {
    if (event.target.matches('input[type="text"]')) updatePrintValue(event.target);
  });
  window.addEventListener('beforeprint', updatePrintSheet);
  addButton.hidden = false;
  addButton.addEventListener('click', () => {
    const row = template.content.querySelector('tr').cloneNode(true);
    const number = String(rows.rows.length + 1);
    for (const field of row.querySelectorAll('input')) {
      field.setAttribute('aria-label', field.getAttribute('aria-label').replace('__row__', number));
    }
    rows.append(row);
    row.querySelector('[type="text"]').focus();
  });
}

const copyButton = document.querySelector('[data-copy-recipe]');
if (copyButton && navigator.clipboard && window.isSecureContext) {
  const spanish = document.documentElement.lang === 'es-MX';
  const status = document.querySelector('[data-copy-result]');
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyButton.dataset.copyRecipe);
      status.textContent = spanish ? 'Enlace copiado.' : 'Link copied.';
    } catch {
      status.textContent = spanish ? 'Mantén presionado el enlace para copiarlo.' : 'Use the recipe link’s menu to copy its address.';
    }
  });
}
