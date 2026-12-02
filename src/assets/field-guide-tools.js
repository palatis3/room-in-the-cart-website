import { clearDraft, readDraft, saveDraft, validSheet, worksheetKey } from './shopping-drafts.mjs';

const worksheet = document.getElementById('worksheet');
if (worksheet) {
  const kind = worksheet.dataset.kind;
  const key = worksheetKey(kind);
  const spanish = document.documentElement.lang === 'es-MX';
  const t = (en, es) => spanish ? es : en;
  const template = worksheet.querySelector('[data-sheet-template]');
  const rows = worksheet.querySelector('tbody');
  const add = worksheet.querySelector('[data-add-line]');
  const reset = worksheet.querySelector('[data-reset-sheet]');
  const status = worksheet.querySelector('[data-sheet-status]');
  const fields = row => [...row.querySelectorAll('input[type=text]')];
  const initial = [...rows.rows].map((row, i) => ({
    id: 'example-' + i, values: fields(row).map(f => f.value), checked: false,
  }));
  const localHint = t('Edits are saved in this browser.', 'Tus cambios se guardan en este navegador.');
  const sessionHint = t('Edits last in this tab. Print a copy to keep them.', 'Los cambios duran en esta pestaña. Imprime una copia para conservarlos.');
  const noStorageHint = t('This browser cannot save these edits. Print a copy to keep them.', 'Este navegador no puede guardar tus cambios. Imprime una copia para conservarlos.');

  let memoryDraft = null;
  function displayRow(record, number) {
    const row = template.content.querySelector('tr').cloneNode(true);
    row.dataset.id = record.id;
    if (record.demoAmount) row.dataset.demoAmount = record.demoAmount;
    if (record.edited) row.dataset.edited = 'true';
    const checkbox = row.querySelector('input[type=checkbox]');
    if (checkbox) checkbox.checked = Boolean(record.checked);
    for (const input of row.querySelectorAll('input')) {
      input.setAttribute('aria-label', input.getAttribute('aria-label').replace('__row__', String(number)));
    }
    fields(row).forEach((field, i) => {
      field.value = record.values[i];
      field.nextElementSibling.textContent = field.value;
    });
    return row;
  }
  function restore() {
    const saved = readDraft(key) || memoryDraft;
    const data = validSheet(saved, kind) ? saved.rows : initial;
    rows.replaceChildren(...data.map((record, i) => displayRow(record, i + 1)));
  }
  function persist() {
    const records = [...rows.rows].map(row => ({
      id: row.dataset.id, values: fields(row).map(field => field.value),
      checked: !!row.querySelector('input[type=checkbox]')?.checked, edited: !!row.dataset.edited,
      demoAmount: row.dataset.demoAmount,
    }));
    const store = saveDraft(key, {rows: records});
    memoryDraft = store ? null : {rows: records};
    const hint = store === 'localStorage' ? localHint : store === 'sessionStorage' ? sessionHint : noStorageHint;
    if (status.textContent !== hint) status.textContent = hint;
    return store;
  }
  restore();
  status.textContent = t('Your draft stays in this browser.', 'Tu borrador se queda en este navegador.');
  worksheet.dataset.printValues = '';
  rows.addEventListener('input', ({target}) => {
    const row = target.closest('tr');
    if (target.type === 'text') target.nextElementSibling.textContent = target.value;
    if (row.dataset.id === 'taco-demo' && target === fields(row)[0] && target.value !== 'Tortillas') {
      row.dataset.id = crypto.randomUUID();
      delete row.dataset.demoAmount;
    }
    row.dataset.edited = 'true';
    persist();
  });
  window.addEventListener('beforeprint', () => {
    for (const field of fields(rows)) field.nextElementSibling.textContent = field.value;
  });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) restore(); });
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  add.hidden = reset.hidden = false;
  add.addEventListener('click', () => {
    const data = {id: crypto.randomUUID(), values: initial[0].values.map(() => '')};
    const row = displayRow(data, rows.rows.length + 1);
    rows.append(row);
    fields(row)[0].focus();
    persist();
  });
  reset.addEventListener('click', () => {
    if (!window.confirm(t('Replace this worksheet with its original example?', '¿Restablecer esta hoja con los datos del ejemplo?'))) return;
    clearDraft(key);
    memoryDraft = null;
    restore();
    status.textContent = t('Worksheet reset.', 'Se restableció la hoja.');
  });
  if (kind === 'list') {
    const url = new URL(location.href);
    const amount = url.searchParams.get('tortillas');
    if (['2', '4'].includes(amount) && url.searchParams.getAll('tortillas').length === 1) {
      let demo = [...rows.rows].find(row => row.dataset.id === 'taco-demo');
      if (!demo) demo = [...rows.rows].find(row => row.dataset.id.startsWith('example-') &&
        !row.dataset.edited && fields(row)[0].value === 'Tortillas');
      if (!demo) {
        demo = displayRow({id: 'taco-demo', values: ['Tortillas', '', '']}, rows.rows.length + 1);
        rows.append(demo);
      }
      demo.dataset.id = 'taco-demo';
      if (demo.dataset.demoAmount !== amount) {
        const quantity = fields(demo)[1];
        quantity.value = amount;
        quantity.nextElementSibling.textContent = amount;
        demo.dataset.demoAmount = amount;
        demo.querySelector('input[type=checkbox]').checked = false;
        const store = persist();
        const receipt = t('Added ' + amount + ' tortillas to buy for taco night.', 'Se agregaron ' + amount + ' tortillas para la cena.');
        status.textContent = store === 'localStorage' ? receipt : receipt + ' ' + status.textContent;
      } else {
        status.textContent = t('The tortillas for this dinner are already on your list.', 'Las tortillas para esta cena ya están en tu lista.');
      }
      url.searchParams.delete('tortillas');
      history.replaceState(history.state, '', url);
    }
    worksheet.querySelector('[data-sheet-estimate]').hidden = false;
    const estimatePath = worksheet.dataset.estimateUrl;
    const links = document.querySelectorAll('main a[href="' + estimatePath + '"]');
    for (const link of links) {
      if (!link.matches('[data-sheet-estimate], .fg-related-link')) continue;
      link.href = estimatePath + '?from=checklist';
      link.addEventListener('contextmenu', persist);
      link.addEventListener('auxclick', persist);
      link.addEventListener('click', event => {
        if (!persist()) {
          event.preventDefault();
          status.textContent = t('Enable browser storage to send this list, or print a copy.', 'Activa el almacenamiento del navegador para enviar la lista o imprime una copia.');
          status.scrollIntoView({block: 'nearest'});
        }
      });
    }
  }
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
