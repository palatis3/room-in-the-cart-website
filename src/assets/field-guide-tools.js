import { clearDraft, readDraft, saveDraft, validSheet, worksheetKey } from './shopping-drafts.mjs';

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
  function displayTitle() {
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
  function displayRow(record, number) {
    const row = template.content.querySelector('tr').cloneNode(true);
    row.dataset.id = record.id;
    if (record.demoAmount) row.dataset.demoAmount = record.demoAmount;
    if (record.edited) row.dataset.edited = 'true';
    if (record.picked === true) row.dataset.picked = 'true';
    if (typeof record.recipeSource?.name === 'string' && typeof record.recipeSource?.quantity === 'string') {
      row.dataset.recipeName = record.recipeSource.name;
      row.dataset.recipeQuantity = record.recipeSource.quantity;
      if (record.recipeSource.recipeKey && record.recipeSource.ingredientId) {
        row.dataset.recipeKey = record.recipeSource.recipeKey;
        row.dataset.ingredientId = record.recipeSource.ingredientId;
      }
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
    return row;
  }
  function restore(saved = memoryDraft || readDraft(key)) {
    const valid = validSheet(saved, kind);
    const data = valid ? saved.rows : initial;
    previousLists = valid && Array.isArray(saved.previousLists) ? saved.previousLists.filter(list => validSheet(list, kind)) : [];
    sampleOnly = !valid || saved.sampleOnly === true;
    lastPick = valid && typeof saved.lastPick?.before === 'boolean' ? saved.lastPick : null;
    rows.replaceChildren(...data.map((record, i) => displayRow(record, i + 1)));
    pantry?.refresh();
    displayTitle();
    refreshStore();
  }
  function currentList() {
    const records = [...rows.rows].map(row => ({
      id: row.dataset.id, values: fields(row).map(field => field.value),
      checked: !!row.querySelector('input[type=checkbox]')?.checked, edited: !!row.dataset.edited,
      demoAmount: row.dataset.demoAmount,
      picked: row.dataset.picked === 'true' || undefined,
      recipeSource: row.dataset.recipeName ? {
        name:row.dataset.recipeName, quantity:row.dataset.recipeQuantity,
        recipeKey:row.dataset.recipeKey, ingredientId:row.dataset.ingredientId,
      } : undefined,
    }));
    const draft = {rows: records};
    if (kind === 'list') Object.assign(draft, {sampleOnly, lastPick});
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
    ? t('You can edit the example here. Your changes stay in this browser.', 'Puedes editar el ejemplo aquí. Tus cambios se quedan en este navegador.')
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
  window.addEventListener('beforeprint', () => {
    for (const field of fields(rows)) field.nextElementSibling.textContent = field.value;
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
        if (pending) count++;
      }
      if (!count) {
        status.textContent = t('Nothing left to buy on this list.', 'Ya no queda nada por comprar en esta lista.');
        return;
      }
      worksheet.dataset.printPending = '';
      window.print();
    });
    const fullPrint = () => { delete worksheet.dataset.printPending; };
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
      // A story creates only its shortage. Older saved drafts have no sampleOnly
      // flag and always retain their groceries.
      if (sampleOnly) {
        rows.replaceChildren();
        lastPick = null;
        sampleOnly = false;
      }
      let demo = [...rows.rows].find(row => row.dataset.id === handoff.id);
      if (demo && demo.dataset.demoAmount !== handoff.amount && fields(demo)[1].value !== demo.dataset.demoAmount) {
        // This amount was changed by the shopper. Keep it when a different
        // dinner quantity arrives and give the new request its own row.
        demo.dataset.id = crypto.randomUUID();
        delete demo.dataset.demoAmount;
        demo = null;
      }
      if (!demo && handoff.id === 'taco-demo') {
        demo = [...rows.rows].find(row => row.dataset.id.startsWith('example-') && !row.dataset.edited &&
          row.dataset.picked !== 'true' && !row.querySelector('input[type=checkbox]').checked && fields(row)[0].value === handoff.name);
      }
      if (!demo) {
        demo = displayRow({id:handoff.id, values:[handoff.name, '', t('Bakery', 'Tortillería')]}, rows.rows.length + 1);
        rows.append(demo);
      }
      demo.dataset.id = handoff.id;
      if (demo.dataset.demoAmount !== handoff.amount) {
        const quantity = fields(demo)[1];
        quantity.value = handoff.amount;
        quantity.nextElementSibling.textContent = handoff.amount;
        demo.dataset.demoAmount = handoff.amount;
        demo.querySelector('input[type=checkbox]').checked = false;
        delete demo.dataset.picked;
        if (lastPick?.id === demo.dataset.id) lastPick = null;
        const store = persist();
        status.textContent = store === 'localStorage' ? handoff.added : handoff.added + ' ' + status.textContent;
      } else {
        status.textContent = handoff.existing;
      }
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
      const named = [...groups.querySelectorAll('input')];
      const checked = named.filter(box => box.checked).length;
      const left = named.length - checked;
      const count = spanish ? checked + ' de ' + named.length + ' en el carrito' : checked + ' of ' + named.length + ' in cart';
      const rest = spanish ? left + (left === 1 ? ' pendiente' : ' pendientes') : left + ' left';
      if (named.length) progress.textContent = count + ' · ' + rest;
      else if ([...rows.rows].some(row => fields(row)[0].value.trim())) {
        progress.textContent = t('You already have everything on this list at home.', 'Ya tienes en casa todos los productos de esta lista.');
      } else {
        progress.textContent = t('Add a grocery in Edit list to start shopping.', 'Agrega un producto en Editar lista para empezar tu compra.');
      }
      const previous = lastPick && sheetRow(lastPick.id);
      undo.disabled = !previous || checkFor(previous).checked || (previous.dataset.picked === 'true') === lastPick.before;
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
      if (panel.hidden) return;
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
            else if (row.dataset.recipeKey?.startsWith('weekly:')) source.textContent = t('From your weekly menu', 'De tu menú semanal');
            else if (row.dataset.recipeKey?.startsWith('restock:')) source.textContent = t('From your pantry count', 'De tu cuenta de la despensa');
            else source.textContent = row.dataset.recipeName ? t('From your recipe', 'De tu receta') : t('For taco night', 'Para la cena de tacos');
            product.append(source);
          }
          const amount = document.createElement('span');
          amount.className = 'fg-store-amount';
          amount.textContent = quantity;
          label.append(box, product, amount);
          item.append(label);
          list.append(item);
        }
        section.append(heading, list);
        content.append(section);
      }
      groups.replaceChildren(content);
      updateProgress();
    };

    function switchView(mode, remember) {
      const store = mode === 'store';
      worksheet.dataset.view = mode;
      panel.hidden = !store;
      if (store) panel.after(printControls, printScope, status);
      else {
        toolbar.append(printControls);
        toolbar.after(printScope, status);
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
    groups.addEventListener('change', event => {
      const box = event.target.closest('input[data-store-id]');
      if (!box) return;
      const row = sheetRow(box.dataset.storeId);
      if (!row) return;
      lastPick = {id: row.dataset.id, before: row.dataset.picked === 'true'};
      row.dataset.picked = String(box.checked);
      sampleOnly = false;
      persist();
      updateProgress();
    });
    undo.addEventListener('click', () => {
      if (!lastPick) return;
      const row = sheetRow(lastPick.id);
      const box = [...groups.querySelectorAll('input')].find(input => input.dataset.storeId === lastPick.id);
      if (!row || !box || undo.disabled) return;
      box.checked = lastPick.before;
      row.dataset.picked = String(box.checked);
      lastPick = null;
      persist();
      updateProgress();
      box.focus();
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
  const monthly = document.getElementById('despensa-mensual');
  function chooseWorksheet(hash) {
    const showMonthly = hash === '#despensa-mensual';
    trip.hidden = showMonthly;
    monthly.hidden = !showMonthly;
    for (const link of choices.querySelectorAll('a')) {
      if ((link.hash === '#despensa-mensual') === showMonthly) link.setAttribute('aria-current', 'true');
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
