import {pickupBasis, pickupLabel} from './worksheet-quantity.mjs';
import {combinedQuantity, contribution, itemKey, obsoleteParts, remainingQuantity} from './list-quantities.mjs';
import {addRecipeShortages, planImport, readDraft, undoListImport, validSheet, worksheetKey} from './shopping-drafts.mjs';

const listKey = worksheetKey('list');
const t = (en, es) => document.documentElement.lang === 'es-MX' ? es : en;
const listURL = () => t('/grocery-list/#worksheet','/es/lista-del-super/#worksheet');

function sourceName(key = '') {
  const kind = key.split(':')[0];
  if (kind === 'pickup') return t('Pickup shortages', 'Faltantes del pedido');
  if (kind === 'taco') return t('Taco night', 'Cena de tacos');
  if (kind === 'estimate') return t('Grocery estimate', 'Estimación del súper');
  if (kind === 'weekly') return t('Weekly menu', 'Menú semanal');
  if (kind === 'dinner') return t('One dinner', 'Una cena');
  if (kind === 'monthly') return t('Monthly pantry plan', 'Despensa mensual');
  if (kind === 'restock') return t('Pantry restock', 'Reposición de despensa');
  return key ? t('Recipe', 'Receta') : t('Grocery list', 'Lista del súper');
}
function rowLocale(row) {
  return row.recipeSource?.locale || (row.recipeSource?.ingredientId || row.recipeSource?.recipeKey || '').match(/(?:^|:)(en-US|es-MX)(?=:|$)/)?.[1];
}
function languageName(locale) {
  if (locale === 'es-MX') return t('Spanish', 'Español');
  if (locale === 'en-US') return t('English', 'Inglés');
  return '';
}
function describePrice(data) {
  if (!data?.price || !['MXN','USD'].includes(data.currency)) return '';
  return ' · ' + data.currency + ' ' + data.price + (data.basisLabel ? ' / ' + data.basisLabel : '');
}
function describeExisting(row) {
  const price = row.pricing;
  const amounts = Object.entries(price?.prices || {}).map(([currency, value]) =>
    describePrice({currency, price:value, basisLabel:price.basisLabel})).join('');
  let state = row.partial ? t('partly picked', 'compra parcial') : row.picked ? t('in cart','en el carrito')
    : row.checked ? t('at home','en casa') : '';
  const basis = row.partial?.quantity === row.values[1] && pickupBasis(row.values[1]);
  if (basis && Number.isFinite(row.partial.amount) && row.partial.amount > 0 && row.partial.amount < basis.total) {
    const format = amount => pickupLabel(amount, basis, document.documentElement.lang);
    state = t('In cart ', 'En el carrito ') + format(row.partial.amount)
      + t(' · Still needed ', ' · Falta comprar ') + format(basis.total - row.partial.amount);
  }
  return [sourceName(row.recipeSource?.recipeKey), languageName(rowLocale(row)), ...row.values.slice(0,2), state].filter(Boolean).join(' · ') + amounts;
}

// This key can only ask for a review. Leave amounts, names and package
// sizes intact. An uncertain match must never enable a combined purchase.
function restockName(name) {
  const part = /^([^()]+)\(([^()]+)\)\s*$/u.exec(name);
  if (!part || !/\b(?:bags?|boxes|box|packs?|cartons?|cans?|bottles?|bolsas?|cajas?|paquetes?|latas?|botellas?|kg|g|ml|l|lb|oz)\b/i.test(part[2])) return itemKey(name);
  return itemKey(part[1]);
}

function inspection(lines, recipe, sheet) {
  const active = validSheet(sheet, 'list') && !sheet.sampleOnly ? sheet.rows.filter(row => row.values[0].trim()) : [];
  const key = recipe.recipeKey || JSON.stringify([recipe.locale,recipe.name.trim().normalize('NFC')]);
  const entries = lines.map(line => {
    const own = active.find(row => row.recipeSource?.recipeKey === key && row.recipeSource.ingredientId === line.id);
    const legacy = active.find(row => !row.recipeSource?.recipeKey && row.id === 'recipe:' + line.id &&
      recipe.ingredients.some(ingredient => line.id === recipe.locale + ':' + ingredient.id && ingredient.name.trim() === row.recipeSource?.name));
    const joined = active.find(row => contribution(row,key,line.id));
    const prior = joined && contribution(joined,key,line.id);
    const included = !!prior && prior.quantity === line.quantity && prior.name === line.name;
    const same = own || legacy || joined;
    const matches = same ? [] : active.filter(row => itemKey(row.values[0]) === itemKey(line.name) ||
      (key.startsWith('restock:') && restockName(row.values[0]) === restockName(line.name)));
    if (same && (same.values[0] !== line.name.trim() || same.values[1] !== line.quantity.trim()) &&
        (same.checked || same.picked || same.partial || same.values[0] !== same.recipeSource?.name ||
         same.values[1] !== same.recipeSource?.quantity)) matches.push(same);
    if (joined && !included && !matches.includes(joined)) matches.push(joined);
    if (included) matches.length = 0;
    const targets = matches.filter(row => (row !== own || prior?.base) && row !== legacy && combinedQuantity(row,line,key,recipe.locale));
    const packageCheck = key.startsWith('restock:') && matches.some(row => itemKey(row.values[0]) !== itemKey(line.name));
    return {line, matches, same, included, targets, packageCheck};
  });
  const foreign = active.some(row => rowLocale(row) && rowLocale(row) !== recipe.locale);
  const withdrawals = obsoleteParts(active,key,lines);
  return {entries, active, key, withdrawals, review:withdrawals.some(({row,part}) => !remainingQuantity(row,part)) || entries.some(entry => entry.matches.length) || (foreign && entries.some(entry => !entry.same))};
}
function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}
function chooseImports(plan, recipe, anchor, changed) {
  return new Promise(resolve => {
    const dialog = element('dialog');
    dialog.className = 'list-import-review';
    dialog.dataset.importReview = '';
    dialog.setAttribute('aria-labelledby','list-import-title');
    const heading = element('h2',t('Review your grocery list','Revisa tu lista del súper'));
    heading.id = 'list-import-title';
    const form = element('form');
    form.method = 'dialog';
    dialog.append(heading, element('p',t('Already on your grocery list','Productos que ya tienes en la lista') + ' · ' + plan.active.length));
    const existing = element('details');
    existing.append(element('summary',t('See existing groceries','Ver los productos guardados')));
    const currentRows = element('ul');
    for (const row of plan.active) currentRows.append(element('li',describeExisting(row)));
    existing.append(currentRows);
    dialog.append(existing);
    dialog.append(element('p', t('Choose what to add or update. A similar item stays separate when selected.','Elige qué agregar o actualizar. Si seleccionas un producto parecido, se agrega en otro renglón.')));
    if (changed) dialog.append(element('p',t('Your list changed. Review the latest quantities.','Cambió tu lista. Revisa las cantidades actualizadas.')));
    const fields = element('fieldset');
    fields.append(element('legend',[recipe.name || sourceName(plan.key), languageName(recipe.locale)].filter(Boolean).join(' · ')));
    const inputs = [];
    const selectors = [];
    for (const entry of plan.entries) {
      const {line,matches,same,included,targets} = entry;
      const group = element('div');
      const label = element('label');
      const input = element('input');
      input.type = 'checkbox';
      input.checked = !matches.length;
      const sameAmount = included || same && same.values[0] === line.name && same.values[1] === line.quantity;
      const action = matches.length ? t('Add separately','Agregar por separado') : sameAmount ? t('Already on list','Ya está en la lista')
        : same ? t('Update','Actualizar') : t('Add','Agregar');
      label.append(input,document.createTextNode(action + ' · ' + line.name + ' · ' + line.quantity + describePrice(line.pricing)));
      group.append(label);
      if (matches.length) group.append(element('small',t('Keep on list','Se conserva en la lista') + ' · ' + matches.map(describeExisting).join(' / ')));
      if (entry.packageCheck) {
        const notice = element('p',t(
          'Check the pack size. Leave this unchecked if the item on your list already covers it.',
          'Revisa el tamaño del paquete. Si ya tienes lo necesario en tu lista, deja la casilla sin marcar.'));
        notice.id = 'review-size-' + inputs.length;
        input.setAttribute('aria-describedby', notice.id);
        group.append(notice);
      }
      let select;
      if (targets.length) {
        const wrap = element('label');
        wrap.append(document.createTextNode(t('Or combine quantities','O sumar cantidades')));
        select = element('select');
        select.dataset.combineWith = '';
        select.append(new Option(t('Choose an existing row','Elige un renglón'),''));
        for (const row of targets) {
          const total = combinedQuantity(row,line,plan.key,recipe.locale).label;
          select.append(new Option(describeExisting(row) + ' → ' + total,row.id));
        }
        select.addEventListener('change',() => { if (select.value) input.checked = false; });
        input.addEventListener('change',() => { if (input.checked) select.value = ''; });
        wrap.append(select);
        group.append(wrap);
      }
      selectors.push(select);
      inputs.push(input);
      fields.append(group);
    }
    for (const {row,part} of plan.withdrawals) {
      const next = remainingQuantity(row,part);
      fields.append(element('p',part.name + ' · ' + t('No longer needed from this source.','Ya no se necesita para este uso.') +
        ' ' + (next ? t('New list quantity: ','Cantidad nueva en la lista: ') + next.label :
          t('Keep your changed or picked quantity: ','Conservar tu cantidad modificada o surtida: ') + row.values[1])));
    }
    form.append(fields);
    const actions = element('div');
    actions.className = 'list-import-actions';
    const apply = element('button',t('Confirm selection','Confirmar selección'));
    apply.value = 'confirm';
    apply.dataset.confirmImport = '';
    const cancel = element('button',t('Cancel','Cancelar'));
    cancel.value = 'cancel';
    actions.append(apply,cancel);
    form.append(actions);
    dialog.append(form);
    document.body.append(dialog);
    dialog.addEventListener('close',() => {
      const decisions = new Map(plan.entries.map(({line,matches,included},index) => {
        const target = selectors[index]?.value;
        const action = target ? {combine:target} : !inputs[index].checked ? 'skip'
          : included ? 'included' : matches.length ? 'separate' : 'apply';
        return [line.id,action];
      }));
      const ok = dialog.returnValue === 'confirm';
      dialog.remove();
      anchor?.focus({preventScroll:true});
      resolve(ok ? decisions : null);
    },{once:true});
    dialog.showModal();
  });
}

export async function reviewRecipeImport(lines, recipe, anchor) {
  let changed = false;
  for (;;) {
    const before = readDraft(listKey);
    const plan = inspection(lines, recipe, before);
    const decisions = plan.review ? await chooseImports(plan,recipe,anchor,changed) :
      new Map(plan.entries.map(({line,included}) => [line.id,included ? 'included' : 'apply']));
    if (!decisions) return 'cancelled';
    const apply = () => JSON.stringify(readDraft(listKey)) === JSON.stringify(before)
      ? addRecipeShortages(lines,recipe,decisions) : 'review-again';
    const saved = navigator.locks ? await navigator.locks.request(listKey,apply) : apply();
    if (saved !== 'review-again') return saved;
    changed = true;
  }
}

export function reviewPlanImport(lines, plan, locale, anchor) {
  const data = planImport(lines,plan,locale);
  return reviewRecipeImport(data.lines,data.recipe,anchor);
}

export function importSummary(receipt) {
  return t('Added','Agregados') + ' ' + receipt.added + ' · ' + t('Updated','Actualizados') + ' ' + receipt.updated +
    ' · ' + t('Removed','Quitados') + ' ' + receipt.removed;
}
function worksheetSummary(receipt) {
  // A single handoff row can stand for several tortillas or wraps.
  if (receipt.demoAmount && (receipt.source === 'taco' || receipt.source === 'pickup')) {
    const food = receipt.source === 'pickup' ? t('wraps', 'tortillas') : 'tortillas';
    const amount = receipt.demoAmount + ' ' + food;
    return receipt.updated
      ? t('Updated your list to ' + amount + '.', 'Cambiaste la cantidad a ' + amount + '.')
      : t('Added ' + amount + ' to your list.', 'Agregaste ' + amount + ' a tu lista.');
  }
  return [
    receipt.added && receipt.added + (receipt.added === 1 ? t(' item added', ' producto agregado') : t(' items added', ' productos agregados')),
    receipt.updated && receipt.updated + (receipt.updated === 1 ? t(' item updated', ' producto actualizado') : t(' items updated', ' productos actualizados')),
    receipt.removed && receipt.removed + (receipt.removed === 1 ? t(' item removed', ' producto eliminado') : t(' items removed', ' productos eliminados')),
  ].filter(Boolean).join(' · ') || t('No changes', 'Sin cambios');
}

// The original handoff stays immutable for Undo. Show the live list quantity after edits.
export function refreshHandoffSummary(host, receipt, row) {
  const summary = host.querySelector('[data-handoff-summary]');
  if (!summary) return;
  const quantity = row?.querySelectorAll('input[type=text]')[1].value.trim();
  const source = sourceName(receipt.source);
  let text = worksheetSummary(receipt);
  if (!row) text = source + t(' · You edited this item.', ' · Editaste este producto.');
  else if (!quantity) text = source + t(' · Quantity cleared', ' · Sin cantidad');
  else if (quantity !== receipt.demoAmount) {
    const tortillas = receipt.source === 'taco' || document.documentElement.lang === 'es-MX';
    const food = tortillas ? (quantity === '1' ? 'tortilla' : 'tortillas') : (quantity === '1' ? 'wrap' : 'wraps');
    const amount = /^\d+$/.test(quantity) ? quantity + ' ' + food : quantity;
    text = t('On your list now', 'Ahora en tu lista') + ' · ' + amount;
  }
  if (host.hasAttribute('data-last-import') && row && quantity === receipt.demoAmount) text = '';
  if (summary.textContent !== text) summary.textContent = text;
}

export function showImportReceipt(host, receipt, restored, rowLink, lastImport = false) {
  host.replaceChildren();
  host.hidden = !receipt || !Array.isArray(receipt.changes);
  if (host.hidden) return;
  host.dataset.sourceLocale = receipt.locale || '';
  const language = receipt.locale !== document.documentElement.lang && languageName(receipt.locale);
  const source = [sourceName(receipt.source), language].filter(Boolean).join(' · ');
  const summary = element('p');
  if (lastImport) {
    summary.append(element('strong',t('Last import','Última importación')), ' · ' + source);
    if (receipt.demoAmount) {
      const current = element('small');
      current.dataset.handoffSummary = '';
      summary.append(current);
    }
  } else if (receipt.demoAmount) {
    const result = element('strong', worksheetSummary(receipt));
    result.dataset.handoffSummary = '';
    summary.append(result);
  } else summary.append(element('strong', source), ' · ' + worksheetSummary(receipt));
  host.append(summary);
  if (receipt.kept?.length && receipt.skippedDinners?.length !== receipt.kept.length) {
    const details = element('details');
    details.append(element('summary',t('Skipped items', 'Productos omitidos') + ' · ' + receipt.kept.length),
      element('p',receipt.kept.join(' / ')));
    if (receipt.skippedExisting) details.append(element('p', t(
      'A grocery with the same name was already here. Estimate this list to check its quantity and price.',
      'Ya había un producto con el mismo nombre. Calcula el costo de esta lista para revisar su cantidad y precio.')));
    host.append(details);
  }
  const actions = element('div');
  actions.className = 'list-import-actions';
  if (!host.closest('#worksheet')) {
    const open = element('a',t('Open grocery list','Abrir lista del súper'));
    open.href = listURL();
    actions.append(open);
  } else if (rowLink && receipt.changes.length && !receipt.previousUndo) {
    actions.append(rowLink);
  }
  if (receipt.changes.length) {
    const undoSource = receipt.undoSource || (!receipt.previousUndo && receipt.source);
    const action = receipt.previousUndo ? t('Undo the last list change','Deshacer el último cambio de la lista') :
      t('Undo this import','Deshacer esta importación');
    const label = undoSource ? action + ' · ' + sourceName(undoSource) : action;
    const undo = element('button',receipt.previousUndo ? label : action);
    undo.setAttribute('aria-label', label);
    undo.type = 'button';
    undo.dataset.undoImport = '';
    undo.addEventListener('click',() => {
      const result = undoListImport(receipt.id);
      if (result) restored(result);
    });
    actions.append(undo);
  }
  if (actions.childElementCount) host.append(actions);
}

export function combinationLabel(row) {
  if (!row.combined?.parts?.length) return '';
  return [sourceName(row.recipeSource?.recipeKey) + ' · ' + row.combined.base,
    ...row.combined.parts.map(part => sourceName(part.key) + ' · ' + part.quantity + (part.unitLabel ? ' ' + part.unitLabel : ''))].join(' + ');
}
