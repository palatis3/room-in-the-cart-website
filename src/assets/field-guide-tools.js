import {combinationLabel, showImportReceipt} from './list-import.mjs';
import {sheetPricing} from './shopping-prices.mjs';
import { affectedGroceryIds, clearDraft, listTransferReceipt, readDraft, saveDraft, validSheet, worksheetKey } from './shopping-drafts.mjs';

import { pickupBasis, pickupLabel } from './worksheet-quantity.mjs';
import { refreshBeanChoice } from './bean-preparation.mjs';
import { pantryLocations } from './pantry-locations.mjs';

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
  const pantry = kind === 'pantry' ? pantryLocations(worksheet, rows, fields, t) : null;
  const initial = [...rows.rows].map((row, i) => ({
    id: 'example-' + i, values: fields(row).map(f => f.value), checked: false,
  }));
  const localHint = t('Edits are saved in this browser.', 'Tus cambios se guardan en este navegador.');
  const sessionHint = t('Edits last in this tab. Print a copy to keep them.', 'Los cambios duran en esta pestaña. Imprime una copia para conservarlos.');
  const noStorageHint = t('This browser cannot save these edits. Print a copy to keep them.', 'Este navegador no puede guardar tus cambios. Imprime una copia para conservarlos.');

  const sheetTitle = worksheet.querySelector('#worksheet-title');
  const exampleTitle = sheetTitle.textContent;
  let memoryDraft = null;
  let sampleOnly = true;
  let lastPick = null;
  let previousLists = [];
  const previousButton = worksheet.querySelector('[data-previous-sheet]');
  let refreshStore = () => {};
  function updatePantryActions() {
    const counted = [...rows.rows].some(row => {
      const [, amount, , reserved] = fields(row);
      return !row.hidden && (amount.value.trim() || reserved.value.trim());
    });
    // A location sheet can also be printed blank and filled in by hand.
    worksheet.querySelector('[data-count-actions]').hidden = !counted && !pantry.currentPlace();
  }
  if (pantry) {
    worksheet.querySelector('#pantry-place').addEventListener('change', updatePantryActions);
    rows.addEventListener('change', updatePantryActions);
    window.addEventListener('hashchange', updatePantryActions);
  }
  function displayTitle() {
    if (pantry) updatePantryActions();
    worksheet.querySelector('[data-sheet-example]').hidden = !sampleOnly;
    if (kind !== 'list') return;
    previousButton.hidden = !previousLists.length;
    const named = [...rows.rows].filter(row => fields(row)[0].value.trim());
    const only = named.length === 1 ? named[0].dataset.id : '';
    let heading = sampleOnly ? exampleTitle : t('Your grocery list', 'Tu lista del súper');
    if (only === 'taco-demo') heading = t('Taco night shopping list', 'Lista para la cena de tacos');
    if (only === 'pickup-wraps') heading = t('Wraps for the next two dinners', 'Tortillas para las próximas dos cenas');
    if (sheetTitle.textContent !== heading) sheetTitle.textContent = heading;
  }
  const dinnerRow = row => row.dataset.recipeKey?.startsWith('dinner:');
  const dinnerLabel = t('Needed for dinner', 'Cantidad para la cena');
  function displayRow(record, number) {
    const row = template.content.querySelector('tr').cloneNode(true);
    row.dataset.id = record.id;
    if (record.demoAmount) row.dataset.demoAmount = record.demoAmount;
    if (record.edited) row.dataset.edited = 'true';
    if (record.picked === true) row.dataset.picked = 'true';
    else if (!record.checked && record.partial?.quantity === record.values[1]) {
      const basis = pickupBasis(record.values[1]);
      const amount = record.partial.amount;
      if (basis && Number.isFinite(amount) && amount > 0 && amount < basis.total &&
          (!basis.whole || Number.isInteger(amount))) row.dataset.partial = String(amount);
    }
    if (typeof record.recipeSource?.name === 'string' && typeof record.recipeSource?.quantity === 'string') {
      row.dataset.recipeName = record.recipeSource.name;
      if (record.recipeSource.locale) row.dataset.recipeLocale = record.recipeSource.locale;
      row.dataset.recipeQuantity = record.recipeSource.quantity;
      if (record.recipeSource.unitLabel) row.dataset.sourceUnit = record.recipeSource.unitLabel;
      if (record.recipeSource.mealTitle) row.dataset.mealTitle = record.recipeSource.mealTitle;
      if (record.recipeSource.aisle !== undefined) row.dataset.recipeAisle = record.recipeSource.aisle;
      if (record.recipeSource.recipeKey && record.recipeSource.ingredientId) {
        row.dataset.recipeKey = record.recipeSource.recipeKey;
        row.dataset.ingredientId = record.recipeSource.ingredientId;
      }
    }
    if (Array.isArray(record.combined?.parts) && record.combined.parts.length) {
      row.dataset.combined = JSON.stringify(record.combined);
      const origin = document.createElement('small');
      origin.dataset.combinedOrigin = '';
      origin.textContent = combinationLabel(record);
      fields(row)[1].parentNode.append(origin);
    }
    const checkbox = row.querySelector('input[type=checkbox]');
    if (checkbox) checkbox.checked = Boolean(record.checked);
    for (const input of row.querySelectorAll('input')) {
      input.setAttribute('aria-label', input.getAttribute('aria-label').replace('__row__', String(number)));
    }
    fields(row).forEach((field, i) => {
      field.value = record.values[i];
      field.nextElementSibling.textContent = field.value;
    });
    if (pantry) {
      refreshBeanChoice(row, document.documentElement.lang, record.beanForm);
      if (record.id === 'example-0') {
        fields(row)[1].placeholder = t('e.g. 8', 'Ej. 8');
        fields(row)[3].placeholder = t('e.g. 2 for lunch', 'Ej. 2 para mañana');
      }
    }
    if (dinnerRow(row)) {
      const required = document.createElement('small');
      required.textContent = dinnerLabel;
      fields(row)[1].before(required);
    }
    if (record.estimateSource) row.dataset.estimateSource = JSON.stringify(record.estimateSource);
    if (kind === 'list' && sheetPricing(record)) {
      row.dataset.pricing = JSON.stringify(record.pricing);
      const price = document.createElement('small');
      price.dataset.savedPricing = '';
      price.textContent = priceText(record.pricing, dinnerRow(row));
      fields(row)[1].parentElement.append(price);
    }
    return row;
  }
  function priceText(pricing, dinner) {
    const prices = Object.entries(pricing.prices).filter(([,value]) => value !== '').map(([code,value]) =>
      code + ' ' + (value.split('.')[0] || '0') + '.' + (value.split('.')[1] || '').padEnd(2, '0'));
    const unit = pricing.checkoutPack ? t('pack', 'paquete') : pricing.basisLabel || t('unit', 'unidad');
    const price = (prices.length ? prices.join(' · ') : t('Price needed', 'Falta el precio')) + ' / ' + unit;
    if (!dinner) return price;
    const count = t('Checkout quantity', 'Cantidad a comprar') + ' · ' + (pricing.count || '—');
    const size = pricing.checkoutPack && (pricing.basisLabel !== 'pack' && pricing.basisLabel
      ? t('Pack size', 'Tamaño del paquete') + ' · ' + pricing.basisLabel : t('Pack size unknown.', 'Tamaño del paquete sin especificar.'));
    return [count, price, size].filter(Boolean).join(' · ');
  }
  let importReceipt;
  const receiptHost = document.createElement('div');
  const receiptLink = document.createElement('a');
  receiptLink.dataset.receiptRow = '';
  let receiptTarget = null;
  receiptLink.addEventListener('click', event => {
    if (!receiptTarget || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    receiptTarget.focus({preventScroll:true});
    receiptTarget.scrollIntoView({block:'center'});
  });
  function refreshReceiptLink() {
    if (!receiptHost.contains(receiptLink)) return;
    const storeView = worksheet.dataset.view === 'store';
    const ids = affectedGroceryIds(importReceipt);
    const boxes = storeView ? new Map([...worksheet.querySelectorAll('[data-store-id]')].map(box => [box.dataset.storeId, box])) : null;
    const current = new Map([...rows.rows].map(row => [row.dataset.id, fields(row)[0]]));
    receiptTarget = null;
    for (const id of ids) {
      const field = current.get(id);
      const target = storeView ? boxes.get(id) : field;
      if (!target || !field?.value.trim()) continue;
      receiptTarget = target;
      target.id = 'grocery-' + (storeView ? 'store-' : 'edit-') + id;
      receiptLink.href = '#' + encodeURIComponent(target.id);
      receiptLink.textContent = t('See ', 'Ver ') + field.value.trim() + t(' in my list', ' en mi lista');
      break;
    }
    receiptLink.hidden = !receiptTarget;
    if (!receiptTarget) receiptLink.removeAttribute('href');
  }
  if (kind === 'list') {
    receiptHost.dataset.importReceipt = '';
    receiptHost.className = 'fg-import-receipt';
    receiptHost.hidden = true;
    sheetTitle.parentElement.after(receiptHost);
  }
  function refreshReceipt() {
    showImportReceipt(receiptHost, importReceipt, result => {
      memoryDraft = null;
      restore();
      status.textContent = result.preserved
        ? t('Import undone. Groceries changed afterward were kept.', 'Se deshizo la importación. Se conservaron los productos que modificaste después.')
        : t('Import undone.', 'Se deshizo la importación.');
      status.tabIndex = -1;
      status.focus();
    }, receiptLink);
    refreshReceiptLink();
  }
  function restore(saved = memoryDraft || readDraft(key)) {
    const valid = validSheet(saved, kind);
    const data = valid && (!saved.sampleOnly || saved.rows.length) ? saved.rows : initial;
    if (kind === 'list') importReceipt = valid ? saved.importReceipt : null;
    previousLists = valid && Array.isArray(saved.previousLists) ? saved.previousLists.filter(list => validSheet(list, kind)) : [];
    sampleOnly = !valid || saved.sampleOnly === true;
    lastPick = valid && typeof saved.lastPick?.before === 'boolean' ? saved.lastPick : null;
    rows.replaceChildren(...data.map((record, i) => displayRow(record, i + 1)));
    pantry?.refresh();
    displayTitle();
    if (kind === 'list') refreshReceipt();
    refreshStore();
  }
  function currentList() {
    const records = [...rows.rows].map(row => ({
      id: row.dataset.id, values: fields(row).map(field => field.value),
      checked: !!row.querySelector('input[type=checkbox]')?.checked, edited: !!row.dataset.edited,
      beanForm: pantry ? row.querySelector('[data-bean-choice] select')?.value || undefined : undefined,
      demoAmount: row.dataset.demoAmount,
      estimateSource: row.dataset.estimateSource ? JSON.parse(row.dataset.estimateSource) : undefined,
      combined: row.dataset.combined ? JSON.parse(row.dataset.combined) : undefined,
      pricing: row.dataset.pricing ? JSON.parse(row.dataset.pricing) : undefined,
      picked: row.dataset.picked === 'true' || undefined,
      partial: row.dataset.partial ? {amount:Number(row.dataset.partial), quantity:fields(row)[1].value} : undefined,
      recipeSource: row.dataset.recipeName ? {
        name:row.dataset.recipeName, quantity:row.dataset.recipeQuantity, locale:row.dataset.recipeLocale,
        recipeKey:row.dataset.recipeKey, ingredientId:row.dataset.ingredientId, aisle:row.dataset.recipeAisle, mealTitle:row.dataset.mealTitle, unitLabel:row.dataset.sourceUnit,
      } : undefined,
    }));
    const draft = {rows: records};
    if (kind === 'list') Object.assign(draft, {sampleOnly, lastPick, importReceipt});
    return draft;
  }
  function persist() {
    displayTitle();
    const draft = currentList();
    if (previousLists.length) draft.previousLists = previousLists;
    const store = saveDraft(key, draft);
    memoryDraft = store ? null : draft;
    const hint = store === 'localStorage' ? localHint : store === 'sessionStorage' ? sessionHint : noStorageHint;
    if (status.textContent !== hint) status.textContent = hint;
    return store;
  }
  restore();
  status.textContent = sampleOnly
    ? t('Edits stay in this browser when storage is available.', 'Si el navegador permite guardar datos, tus cambios se quedan aquí.')
    : t('Your saved draft is open in this browser.', 'Estás viendo el borrador que guardaste en este navegador.');
  function showPlanReview() {
    const review = readDraft(key)?.planReview;
    if (Array.isArray(review) && review.length) {
      status.textContent = t('Kept your existing entries. Compare them with the plan’s amounts below.', 'Se conservaron tus productos. Compara sus cantidades con las del plan.') + ' ' + review.join(' / ');
    }
  }
  showPlanReview();
  worksheet.dataset.printValues = '';
  rows.addEventListener('input', ({target}) => {
    const row = target.closest('tr');
    if (target.type === 'text') target.nextElementSibling.textContent = target.value;
    if (row.dataset.pricing && fields(row).slice(0,2).includes(target)) {
      delete row.dataset.pricing;
      row.querySelector('[data-saved-pricing]')?.remove();
    }
    if (kind === 'list' && (target === fields(row)[0] || target === fields(row)[1] || (target.type === 'checkbox' && target.checked))) {
      delete row.dataset.partial;
      if (lastPick?.id === row.dataset.id) lastPick = null;
    }
    if (pantry && target === fields(row)[0]) refreshBeanChoice(row, document.documentElement.lang);
    if (row.dataset.demoAmount && target === fields(row)[0]) {
      row.dataset.id = crypto.randomUUID();
      delete row.dataset.demoAmount;
    }
    if (target.type === 'checkbox' && target.checked) {
      delete row.dataset.picked;
      if (lastPick?.id === row.dataset.id) lastPick = null;
    }
    row.dataset.edited = 'true';
    sampleOnly = false;
    persist();
    refreshStore();
  });
  function printRemainder(row) {
    if (!row.dataset.partial) return;
    const quantity = fields(row)[1];
    const basis = pickupBasis(quantity.value);
    if (basis) {
      const left = pickupLabel(basis.total - Number(row.dataset.partial), basis.unit, document.documentElement.lang);
      quantity.nextElementSibling.textContent = dinnerRow(row) ? quantity.value + ' · ' + t('Left to buy', 'Falta comprar') + ' · ' + left : left;
    }
  }
  window.addEventListener('beforeprint', () => {
    for (const row of rows.rows) {
      for (const field of fields(row)) field.nextElementSibling.textContent = field.value;
      if (worksheet.hasAttribute('data-print-pending')) printRemainder(row);
    }
  });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) restore(); });
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  add.hidden = reset.hidden = false;
  add.addEventListener('click', () => {
    const data = {id: crypto.randomUUID(), values: initial[0].values.map(() => '')};
    if (pantry) data.values[2] = pantry.currentPlace();
    const row = displayRow(data, rows.rows.length + 1);
    rows.append(row);
    fields(row)[0].focus();
    sampleOnly = false;
    persist();
  });
  reset.addEventListener('click', () => {
    if (kind === 'list') return;
    if (!window.confirm(t('Replace this worksheet with its original example?', '¿Restablecer esta hoja con los datos del ejemplo?'))) return;
    clearDraft(key);
    memoryDraft = null;
    restore();
    status.textContent = t('Worksheet reset.', 'Se restableció la hoja.');
  });
  if (kind === 'list') {
    worksheet.querySelector('[data-list-starters]').hidden = false;
    const blank = worksheet.querySelector('[data-blank-sheet]');
    blank.hidden = false;
    const focusTitle = () => {
      sheetTitle.tabIndex = -1;
      sheetTitle.focus();
    };
    function changeList(next, restoring = false) {
      const current = currentList();
      const savedLists = [...previousLists];
      if (restoring) savedLists.shift();
      if (!current.sampleOnly && current.rows.some(row => row.checked || row.picked || row.values.some(value => value.trim()))) {
        if (restoring) savedLists.push(current);
        else savedLists.unshift(current);
      }
      restore({...next, previousLists:savedLists});
      persist();
      if (next.sampleOnly || restoring) focusTitle();
      else fields(rows.rows[0])[0].focus();
    }
    blank.addEventListener('click', () => changeList({sampleOnly:false, rows:initial.map(() => ({
      id:crypto.randomUUID(), values:['', '', ''], checked:false,
    }))}));
    reset.addEventListener('click', () => changeList({sampleOnly:true, rows:initial}));
    previousButton.addEventListener('click', () => changeList(previousLists[0], true));
    worksheet.addEventListener('plan-transfer', () => {
      memoryDraft = null;
      restore();
      switchView('edit', true);
      status.textContent = t('Your plan is on the checklist.', 'Tu lista ya incluye las cantidades del plan.');
      showPlanReview();
      focusTitle();
    });
    const printPending = worksheet.querySelector('[data-print-pending]');
    printPending.hidden = false;
    printPending.addEventListener('click', () => {
      let count = 0;
      for (const row of rows.rows) {
        const pending = fields(row)[0].value.trim() && !row.querySelector('[type=checkbox]').checked && row.dataset.picked !== 'true';
        row.toggleAttribute('data-skip-pending', !pending);
        if (pending) {
          printRemainder(row);
          count++;
        }
      }
      if (!count) {
        status.textContent = t('Nothing left to buy on this list.', 'Ya no queda nada por comprar en esta lista.');
        return;
      }
      worksheet.dataset.printPending = '';
      window.print();
    });
    const fullPrint = () => {
      delete worksheet.dataset.printPending;
      for (const row of rows.rows) fields(row)[1].nextElementSibling.textContent = fields(row)[1].value;
    };
    window.addEventListener('afterprint', fullPrint);
    worksheet.querySelector('[data-print-guide]').addEventListener('click', fullPrint, {capture:true});
    const url = new URL(location.href);
    let handoff;
    const quantities = url.searchParams.getAll('tortillas');
    const pickup = url.searchParams.getAll('pickup');
    if (quantities.length === 1 && ['2', '4'].includes(quantities[0]) && !pickup.length) {
      const amount = quantities[0];
      handoff = {id:'taco-demo', key:'tortillas', name:'Tortillas', amount,
        added:t('Added ' + amount + ' tortillas to buy for taco night.', 'Se agregaron ' + amount + ' tortillas para la cena.'),
        existing:t('The tortillas for this dinner are already on your list.', 'Las tortillas para esta cena ya están en tu lista.')};
    } else if (pickup.length === 1 && pickup[0] === 'wraps' && !quantities.length) {
      handoff = {id:'pickup-wraps', key:'pickup', name:t('Wraps', 'Tortillas'), amount:'6',
        added:t('Added 6 wraps for Tuesday and Wednesday.', 'Se agregaron 6 tortillas para el martes y el miércoles.'),
        existing:t('The wraps for these dinners are already on your list.', 'Las tortillas para estas cenas ya están en tu lista.')};
    }
    if (handoff) {
      const before = currentList();
      // A story creates only its shortage. Older saved drafts have no sampleOnly
      // flag and always retain their groceries.
      if (sampleOnly) {
        rows.replaceChildren();
        lastPick = null;
        sampleOnly = false;
      }
      // A later serving change gets a separate row when the original amount was edited.
      // Stable IDs let both the estimator and Undo keep the shopper's original row.
      let revision = 0;
      let demo = null;
      for (const row of rows.rows) {
        const id = row.dataset.id;
        const version = id === handoff.id ? 1 : id.startsWith(handoff.id + ':') ? Number(id.split(':')[1]) : 0;
        if (row.dataset.demoAmount && Number.isSafeInteger(version) && version > revision) {
          demo = row;
          revision = version;
        }
      }
      if (demo && demo.dataset.demoAmount !== handoff.amount &&
          (demo.dataset.partial || fields(demo)[1].value !== demo.dataset.demoAmount)) demo = null;
      if (!demo && !revision && handoff.id === 'taco-demo') {
        demo = [...rows.rows].find(row => row.dataset.id.startsWith('example-') && !row.dataset.edited &&
          row.dataset.picked !== 'true' && !row.dataset.partial && !row.querySelector('input[type=checkbox]').checked && fields(row)[0].value === handoff.name);
      }
      if (!demo) {
        const id = revision ? handoff.id + ':' + (revision + 1) : handoff.id;
        demo = displayRow({id, values:[handoff.name, '', t('Bakery', 'Tortillería')]}, rows.rows.length + 1);
        rows.append(demo);
      } else if (!demo.dataset.demoAmount) demo.dataset.id = handoff.id;
      if (demo.dataset.demoAmount !== handoff.amount) {
        const quantity = fields(demo)[1];
        quantity.value = handoff.amount;
        quantity.nextElementSibling.textContent = handoff.amount;
        demo.dataset.demoAmount = handoff.amount;
        demo.querySelector('input[type=checkbox]').checked = false;
        delete demo.dataset.picked;
        delete demo.dataset.partial;
        if (lastPick?.id === demo.dataset.id) lastPick = null;
      }
      const source = handoff.id === 'pickup-wraps' ? 'pickup' : 'taco';
      importReceipt = listTransferReceipt(before,currentList(),source,document.documentElement.lang);
      const store = persist();
      const changed = importReceipt.added || importReceipt.updated || importReceipt.removed;
      const message = changed ? handoff.added : handoff.existing;
      status.textContent = store === 'localStorage' ? message : message + ' ' + status.textContent;
      if (store) refreshReceipt();
      else { receiptHost.replaceChildren(); receiptHost.hidden = true; }
      url.searchParams.delete(handoff.key);
      history.replaceState(history.state, '', url);
    }
    const panel = worksheet.querySelector('#store-mode');
    const viewSwitch = worksheet.querySelector('[data-list-views]');
    const progress = panel.querySelector('[data-store-progress]');
    const undo = panel.querySelector('[data-store-undo]');
    const groups = panel.querySelector('[data-store-groups]');
    const toolbar = viewSwitch.parentElement;
    const printControls = toolbar.querySelector('.fg-list-print-controls');
    const printScope = worksheet.querySelector('.fg-print-scope');
    const viewKey = key + ':view';
    const sheetRow = id => [...rows.rows].find(row => row.dataset.id === id);
    const checkFor = row => row?.querySelector('input[type=checkbox]');

    function updateProgress() {
      const named = [...groups.querySelectorAll('[data-store-id]')];
      const checked = named.filter(box => box.checked).length;
      const left = named.length - checked;
      const count = spanish ? checked + ' de ' + named.length + ' en el carrito' : checked + ' of ' + named.length + ' in cart';
      const rest = spanish ? left + (left === 1 ? ' pendiente' : ' pendientes') : left + ' left';
      const partialCount = [...rows.rows].filter(row => row.dataset.partial).length;
      const fullyPicked = t(checked + ' of ' + named.length + ' fully picked', checked + ' de ' + named.length + ' completos');
      const partial = t('Partly picked: ', 'Con compra parcial: ') + partialCount;
      if (named.length) progress.textContent = partialCount ? fullyPicked + ' · ' + partial + ' · ' + rest : count + ' · ' + rest;
      else if ([...rows.rows].some(row => fields(row)[0].value.trim())) {
        progress.textContent = t('You already have everything on this list at home.', 'Ya tienes en casa todos los productos de esta lista.');
      } else {
        progress.textContent = t('Add a grocery in Edit list to start shopping.', 'Agrega un producto en Editar lista para empezar tu compra.');
      }
      const previous = lastPick && sheetRow(lastPick.id);
      undo.disabled = !previous || checkFor(previous).checked ||
        ((previous.dataset.picked === 'true') === lastPick.before && Number(previous.dataset.partial || 0) === (lastPick.beforePartial || 0));
    }
    function groupRows(forEditing) {
      const aisles = new Map();
      const unassigned = [];
      for (const row of rows.rows) {
        const [name, quantity, aisle] = fields(row).map(input => input.value.trim());
        if (!forEditing && (!name || checkFor(row).checked)) continue;
        const item = {row, name, quantity};
        if (!aisle) { unassigned.push(item); continue; }
        const aisleKey = aisle.replace(/\s+/g, ' ').toLocaleLowerCase(document.documentElement.lang);
        if (!aisles.has(aisleKey)) aisles.set(aisleKey, {name: aisle, items: []});
        aisles.get(aisleKey).items.push(item);
      }
      const sections = [...aisles.values()];
      if (unassigned.length) sections.push({name:t('Other groceries', 'Otros productos'), items:unassigned});
      return sections;
    }
    const groupButton = worksheet.querySelector('[data-group-aisles]');
    groupButton.hidden = false;
    groupButton.addEventListener('click', () => {
      const ordered = groupRows(true).flatMap(section => section.items.map(item => item.row));
      rows.replaceChildren(...ordered);
      ordered.forEach((row, index) => {
        for (const field of row.querySelectorAll('input')) {
          field.setAttribute('aria-label', field.getAttribute('aria-label').replace(/\d+$/, String(index + 1)));
        }
      });
      persist();
      status.textContent = t('Rows grouped by aisle. ', 'Se agruparon los renglones por pasillo. ') + status.textContent;
    });
    refreshStore = function () {
      if (panel.hidden) {refreshReceiptLink(); return;}
      const sections = groupRows(false);
      const content = document.createDocumentFragment();
      for (const [index, aisle] of sections.entries()) {
        const section = document.createElement('section');
        const heading = document.createElement('h3');
        heading.id = 'fg-store-aisle-' + index;
        heading.textContent = aisle.name;
        section.setAttribute('aria-labelledby', heading.id);
        const list = document.createElement('ul');
        for (const {row, name, quantity} of aisle.items) {
          const item = document.createElement('li');
          const label = document.createElement('label');
          const box = document.createElement('input');
          box.type = 'checkbox';
          box.dataset.storeId = row.dataset.id;
          box.checked = row.dataset.picked === 'true';
          const product = document.createElement('span');
          product.className = 'fg-store-name';
          product.textContent = name;
          if (row.dataset.demoAmount || row.dataset.recipeName) {
            const source = document.createElement('small');
            if (row.dataset.id === 'pickup-wraps') source.textContent = t('For Tuesday and Wednesday', 'Para el martes y el miércoles');
            else if (row.dataset.recipeKey?.startsWith('monthly:')) source.textContent = t('From the monthly pantry plan', 'De tu despensa mensual');
            else if (row.dataset.mealTitle) source.textContent = t('For ', 'Para ') + row.dataset.mealTitle;
            else if (row.dataset.recipeKey?.startsWith('weekly:')) source.textContent = t('From your weekly menu', 'De tu menú semanal');
            else if (row.dataset.recipeKey?.startsWith('restock:')) source.textContent = t('From your pantry count', 'De tu cuenta de la despensa');
            else source.textContent = row.dataset.recipeName ? t('From your recipe', 'De tu receta') : t('For taco night', 'Para la cena de tacos');
            product.append(source);
          }
          if (dinnerRow(row)) {
            const need = document.createElement('small');
            need.textContent = dinnerLabel + ' · ' + quantity;
            product.append(need);
          }
          if (row.dataset.pricing) {
            const price = document.createElement('small');
            price.textContent = priceText(JSON.parse(row.dataset.pricing), dinnerRow(row));
            product.append(price);
          }
          const amount = document.createElement('span');
          amount.className = 'fg-store-amount';
          const basis = pickupBasis(quantity);
          const picked = Number(row.dataset.partial || 0);
          amount.textContent = dinnerRow(row) ? '' : quantity;
          if (basis && picked) {
            label.className = 'fg-partly-picked';
            const format = number => pickupLabel(number, basis.unit, document.documentElement.lang);
            amount.textContent = t('In cart: ', 'En el carrito: ') + format(picked) +
              t(' · Left: ', ' · Falta: ') + format(basis.total - picked);
          }
          label.append(box, product, amount);
          item.append(label);
          if (basis) {
            const edit = document.createElement('button');
            edit.type = 'button';
            edit.className = 'fg-pick-amount';
            edit.dataset.partialFor = row.dataset.id;
            edit.textContent = picked ? t('Change amount', 'Cambiar cantidad') : t('Enter amount picked', 'Anotar cuánto llevas');
            edit.setAttribute('aria-label', edit.textContent + ' · ' + name);
            edit.setAttribute('aria-expanded', 'false');
            item.append(edit);
          }
          list.append(item);
        }
        section.append(heading, list);
        content.append(section);
      }
      groups.replaceChildren(content);
      refreshReceiptLink();
      updateProgress();
    };

    function switchView(mode, remember) {
      const store = mode === 'store';
      worksheet.dataset.view = mode;
      panel.hidden = !store;
      if (store) panel.after(printControls, printScope, status);
      else {
        toolbar.append(printControls);
        toolbar.after(status);
        worksheet.querySelector('.fg-list-starters').after(printScope);
      }
      for (const button of viewSwitch.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(button.dataset.listView === mode));
      }
      if (remember) {
        saveDraft(viewKey, {mode});
        if (store && sampleOnly) persist();
      }
      refreshStore();
    }
    viewSwitch.hidden = false;
    for (const button of viewSwitch.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        const mode = button.dataset.listView;
        switchView(mode, true);
        const url = new URL(location.href);
        url.hash = mode === 'store' ? 'store-mode' : 'worksheet';
        if (url.href !== location.href) {
          history.replaceState(history.state, '', url);
          window.dispatchEvent(new Event('hashchange'));
        }
      });
    }
    const rememberedView = () => readDraft(viewKey)?.mode === 'store' ? 'store' : 'edit';
    function requestedView() {
      if (location.hash === '#store-mode') return 'store';
      if (location.hash === '#worksheet') return 'edit';
      return rememberedView();
    }
    switchView(requestedView(), ['#store-mode', '#worksheet'].includes(location.hash));
    window.addEventListener('hashchange', () => {
      const mode = location.hash === '#store-mode' ? 'store' : location.hash === '#worksheet' ? 'edit' : null;
      if (mode && mode !== worksheet.dataset.view) switchView(mode, true);
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) switchView(requestedView(), false);
    });
    function writePick(row, full, partial) {
      row.dataset.picked = String(full);
      if (partial) row.dataset.partial = String(partial);
      else delete row.dataset.partial;
      sampleOnly = false;
      persist();
      refreshStore();
      [...groups.querySelectorAll('[data-store-id]')].find(box => box.dataset.storeId === row.dataset.id)?.focus({preventScroll:true});
    }

    function rememberPick(row) {
      lastPick = {id:row.dataset.id, before:row.dataset.picked === 'true', beforePartial:Number(row.dataset.partial || 0)};
    }

    groups.addEventListener('change', event => {
      const box = event.target.closest('input[data-store-id]');
      if (!box) return;
      const row = sheetRow(box.dataset.storeId);
      rememberPick(row);
      writePick(row, box.checked, 0);
    });

    const editorTemplate = panel.querySelector('[data-pick-template]');
    groups.addEventListener('click', event => {
      const button = event.target.closest('[data-partial-for]');
      if (!button) return;
      const open = groups.querySelector('[data-pick-editor]');
      if (open) {
        const trigger = open.previousElementSibling;
        trigger.setAttribute('aria-expanded', 'false');
        open.remove();
        if (trigger === button) return;
      }
      const row = sheetRow(button.dataset.partialFor);
      const [name, quantity] = fields(row).map(input => input.value);
      const basis = pickupBasis(quantity);
      if (!basis) return;
      const form = editorTemplate.content.firstElementChild.cloneNode(true);
      const input = form.querySelector('input');
      const total = pickupLabel(basis.total, basis.unit, document.documentElement.lang);
      form.querySelector('[data-pick-label]').textContent = t('Total in cart for ', 'Total en el carrito de ') +
        name + t(' (of ', ' (de ') + total + ')';
      input.max = String(basis.total);
      input.step = basis.whole ? '1' : '0.000001';
      input.inputMode = basis.whole ? 'numeric' : 'decimal';
      input.value = row.dataset.picked === 'true' ? String(basis.total) : row.dataset.partial || '';
      const error = form.querySelector('#fg-pick-error');
      input.addEventListener('invalid', event => {
        event.preventDefault();
        const guidance = basis.whole
          ? t(`Enter a whole number from 0 to ${total}.`, `Anota una cantidad entera entre 0 y ${total}.`)
          : t(`Enter an amount from 0 to ${total} using up to 6 decimal places.`,
              `Anota una cantidad entre 0 y ${total}, con un máximo de 6 decimales.`);
        input.setAttribute('aria-invalid', 'true');
        error.textContent = guidance;
        input.focus();
      });
      input.addEventListener('input', () => {
        if (input.validity.valid && input.hasAttribute('aria-invalid')) {
          input.removeAttribute('aria-invalid');
          error.textContent = '';
        }
      });
      button.after(form);
      button.setAttribute('aria-expanded', 'true');
      input.focus();
      const cancel = () => {
        form.remove();
        button.setAttribute('aria-expanded', 'false');
        button.focus();
      };
      form.querySelector('[data-pick-cancel]').addEventListener('click', cancel);
      form.addEventListener('keydown', key => { if (key.key === 'Escape') { key.preventDefault(); cancel(); } });
      form.addEventListener('submit', submission => {
        submission.preventDefault();
        const amount = input.valueAsNumber;
        const full = amount === basis.total;
        const partial = full ? 0 : amount;
        if (full === (row.dataset.picked === 'true') && partial === Number(row.dataset.partial || 0)) {
          cancel();
          return;
        }
        rememberPick(row);
        writePick(row, full, partial);
      });
    });
    undo.addEventListener('click', () => {
      if (!lastPick || undo.disabled) return;
      const row = sheetRow(lastPick.id);
      if (!row) return;
      const {before, beforePartial} = lastPick;
      lastPick = null;
      writePick(row, before, beforePartial || 0);
    });
    worksheet.querySelector('[data-estimate-next]').hidden = false;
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

const choices = document.querySelector('[data-monthly-choices]');
if (choices) {
  const trip = document.querySelector('[data-trip-worksheet]');
  const monthly = document.querySelector('[data-month-planner]');
  function chooseWorksheet(hash) {
    const target = document.getElementById(hash.slice(1));
    const showMonthly = target !== null && monthly.contains(target);
    trip.hidden = showMonthly;
    monthly.hidden = !showMonthly;
    for (const link of choices.querySelectorAll('a')) {
      if ((link.hash === '#' + monthly.id) === showMonthly) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }
  choices.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) chooseWorksheet(link.hash);
  });
  window.addEventListener('hashchange', () => chooseWorksheet(location.hash));
  chooseWorksheet(location.hash);
}

const repeat = document.querySelector('[data-repeat-recipe]');
if (repeat) {
  const es = document.documentElement.lang === 'es-MX';
  const toggle = repeat.querySelector('input');
  function showRecipeList() {
    const twice = toggle.checked;
    document.querySelector('[data-recipe-total]').textContent = es
      ? (twice ? '8 huevos y 2 jitomates' : '4 huevos y 1 jitomate')
      : (twice ? '8 eggs and 2 tomatoes' : '4 eggs and 1 tomato');
    document.querySelector('[data-recipe-buy]').textContent = es
      ? (twice ? '4 huevos y 2 jitomates' : '1 jitomate')
      : (twice ? '4 eggs and 2 tomatoes' : '1 tomato');
  }
  toggle.addEventListener('change', showRecipeList);
  window.addEventListener('pageshow', showRecipeList);
  repeat.hidden = false;
}

const copyButton = document.querySelector('[data-copy-recipe]');
if (copyButton) {
  const spanish = document.documentElement.lang === 'es-MX';
  const status = document.querySelector('[data-copy-result]');
  const address = document.querySelector('[data-recipe-address]');
  copyButton.hidden = false;
  address.hidden = true;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyButton.dataset.copyRecipe);
      status.textContent = spanish ? 'Enlace copiado.' : 'Link copied.';
      address.hidden = true;
    } catch {
      address.hidden = false;
      address.textContent = copyButton.dataset.copyRecipe;
      address.focus();
      status.textContent = spanish ? 'Copia la dirección desde el menú del enlace.' : 'Copy the address from the link’s menu.';
    }
  });
}
