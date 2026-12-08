import {applyCombination, contribution, obsoleteParts, removeContribution} from './list-quantities.mjs';
import {mergePackEstimate, validTrip, syncPlanPricing} from './shopping-prices.mjs';
export {syncPlanPricing} from './shopping-prices.mjs';
import {defaultGroceryAisle} from './grocery-aisles.mjs';

// A session draft still works when the browser disallows persistent storage.
export const worksheetKey = kind => 'roominthecart:worksheet:v1:' + kind;
export const tripKey = 'roominthecart:trip:v1';

export function readDraft(key) {
  for (const store of ['sessionStorage', 'localStorage']) {
    try {
      const json = window[store].getItem(key);
      if (json !== null) return JSON.parse(json);
    } catch { /* Try the other browser store. */ }
  }
  return null;
}

export function saveDraft(key, data) {
  const json = JSON.stringify(data);
  for (const store of ['localStorage', 'sessionStorage']) {
    try {
      window[store].setItem(key, json);
      if (store === 'localStorage') {
        try { sessionStorage.removeItem(key); } catch { /* The durable copy is saved. */ }
      }
      return store;
    } catch { /* Try the other browser store. */ }
  }
  return null;
}

export function clearDraft(key) {
  for (const store of ['localStorage', 'sessionStorage']) {
    try { window[store].removeItem(key); } catch { /* Storage may be unavailable. */ }
  }
}

export function validSheet(data, kind) {
  const width = kind === 'list' ? 3 : 4;
  return Array.isArray(data?.rows) && new Set(data.rows.map(r => r?.id)).size === data.rows.length &&
    data.rows.every(r => typeof r?.id === 'string' && Array.isArray(r.values) &&
      r.values.length === width && r.values.every(value => typeof value === 'string'));
}

// Add a recipe's known shortages to the same worksheet the shopper already edits.
// Source values distinguish a changed recipe quantity from a shopper's correction.
export function addRecipeShortages(lines, recipe, decisions) {
  if (!Array.isArray(lines) || (!recipe && !lines.length) || lines.some(line =>
    ![line?.id, line?.name, line?.quantity].every(value => typeof value === 'string' && value.trim()) ||
    (line.aisle !== undefined && typeof line.aisle !== 'string')
  ) || new Set(lines.map(line => line.id)).size !== lines.length) return null;

  const key = worksheetKey('list');
  let previous = null;
  // Never replace a user's existing but unreadable or newer-format worksheet.
  for (const store of ['sessionStorage', 'localStorage']) {
    let raw;
    try { raw = window[store].getItem(key); } catch { continue; }
    if (raw === null) continue;
    try { previous = JSON.parse(raw); } catch { return null; }
    if (!validSheet(previous, 'list')) return null;
    break;
  }
  const before = previous && !previous.sampleOnly ? structuredClone(previous.rows) : [];
  const draft = previous && previous.sampleOnly !== true ? previous : {...previous, rows: [], lastPick:null};
  delete draft.planReview;
  const review = [];
  const normalize = value => value.trim().normalize('NFC').replace(/\s+/g, ' ').toLowerCase();
  const recipeKey = recipe && (recipe.recipeKey || JSON.stringify([recipe.locale, recipe.name.trim().normalize('NFC')]));
  const byIngredient = new Map();
  if (recipe) {
    // Older transfers stored the locale and ingredient ID but no recipe name.
    // Keep recognized row IDs so prices already entered in the estimator survive.
    const legacyIngredients = new Map(recipe.ingredients.map(item => ['recipe:' + recipe.locale + ':' + item.id, item]));
    const needed = new Set(lines.map(line => line.id));
    draft.rows = draft.rows.filter(row => {
      const source = row.recipeSource;
      if (!source) return true;
      const oldIngredient = legacyIngredients.get(row.id);
      if (!source.recipeKey && oldIngredient && source.name === oldIngredient.name.trim()) {
        source.recipeKey = recipeKey;
        source.ingredientId = recipe.locale + ':' + oldIngredient.id;
      }
      if (source.recipeKey !== recipeKey) return true;
      byIngredient.set(source.ingredientId, row);
      if (needed.has(source.ingredientId)) return true;
      return row.edited || row.checked || row.picked || row.partial || row.combined || row.values[2] !== (source.aisle || '') ||
        row.values[0] !== source.name || row.values[1] !== source.quantity;
    });
    const withdrawals = decisions ? obsoleteParts(draft.rows,recipeKey,lines) : [];
    for (const {row,part} of withdrawals) {
      if (!removeContribution(row,part)) review.push(row.values[0] + ' · ' + row.values[1]);
    }
    if (!lines.length && !byIngredient.size && !withdrawals.length) return 'unchanged';
    if (draft.lastPick && !draft.rows.some(row => row.id === draft.lastPick.id)) draft.lastPick = null;
  }
  const byId = new Map(draft.rows.map(row => [row.id, row]));
  for (const line of lines) {
    const id = 'recipe:' + line.id;
    const name = line.name.trim();
    const quantity = line.quantity.trim();
    let row = recipe ? byIngredient.get(line.id) : byId.get(id);
    const decision = decisions?.get(line.id);
    if (decision?.combine) {
      const target = byId.get(decision.combine);
      if (!target || !applyCombination(target, line, recipeKey, recipe.locale)) return null;
      continue;
    }
    if (decision === 'included') continue;
    if (decision === 'skip') {
      review.push(name + ' · ' + quantity);
      continue;
    }
    if (decision === 'separate') {
      // An independently needed amount gets a new tracking ID. Keep the old contribution as history.
      for (const existing of draft.rows) {
        const part = contribution(existing,recipeKey,line.id);
        if (part) part.id = 'retained:' + existing.id + ':' + line.id;
      }
    }
    if (decision === 'separate' && row) {
      // The original remains a personal row with its original label and shopping progress.
      row.recipeSource.ingredientId = 'retained:' + row.id;
      row.edited = true;
      row = null;
    }
    const aisle = line.aisle?.trim() ?? defaultGroceryAisle(recipe?.locale, name);
    const recipeSource = {...row?.recipeSource, name, quantity, aisle};
    if (line.unitLabel) recipeSource.unitLabel = line.unitLabel;
    if (typeof line.mealTitle === 'string') recipeSource.mealTitle = line.mealTitle;
    if (recipe) Object.assign(recipeSource, {recipeKey, ingredientId:line.id});
    if (!row) {
      if (!decision && recipe?.plan && draft.rows.some(existing => existing.recipeSource?.recipeKey !== recipeKey &&
          normalize(existing.values[0]) === normalize(name))) {
        review.push(name + ' · ' + quantity);
        continue;
      }
      const rowId = byId.has(id) ? 'recipe:' + crypto.randomUUID() : id;
      const added = {id:rowId, values:[name, quantity, aisle], checked:false, recipeSource};
      if (line.pricing) syncPlanPricing(added, line);
      draft.rows.push(added);
      continue;
    }
    const source = row.recipeSource;
    if (!source) continue; // Preserve an unrelated saved row even if its ID happens to match.
    if (decisions && (row.checked || row.picked || row.partial) && (row.values[0] !== name || row.values[1] !== quantity)) {
      review.push(name + ' · ' + quantity);
      continue;
    }
    if (recipe?.plan && (row.values[0] !== source.name || row.values[1] !== source.quantity)) {
      review.push(name + ' · ' + quantity);
      continue;
    }
    const nextName = row.values[0] === source.name ? name : row.values[0];
    const nextQuantity = row.values[1] === source.quantity ? quantity : row.values[1];
    if (nextName !== row.values[0] || nextQuantity !== row.values[1]) {
      row.values[0] = nextName;
      row.values[1] = nextQuantity;
      row.checked = false;
      row.picked = false;
      if (draft.lastPick?.id === row.id) draft.lastPick = null;
    }
    if (!row.edited && row.values[2] === (source.aisle || '')) row.values[2] = aisle;
    row.recipeSource = recipeSource;
    if (line.pricing) syncPlanPricing(row, line);
  }
  if (recipe?.plan) {
    // Keep printable blank slots after groceries when a plan arrives on a blank worksheet.
    const written = row => row.checked || row.picked || row.values.some(value => value.trim());
    draft.rows = draft.rows.filter(written).concat(draft.rows.filter(row => !written(row)));
  }
  if (review.length) draft.planReview = review;
  draft.sampleOnly = false;
  if (decisions) {
    const oldRows = new Map(before.map((row, index) => [row.id, {row, index}]));
    const changes = [];
    for (const row of draft.rows) {
      const old = oldRows.get(row.id);
      if (!old || rowSignature(old.row) !== rowSignature(row)) {
        changes.push({id:row.id, before:old?.row, index:old?.index, after:rowSignature(row)});
      }
      oldRows.delete(row.id);
    }
    for (const [id, old] of oldRows) changes.push({id, before:old.row, index:old.index});
    const added = changes.filter(change => !change.before).length;
    const updated = changes.filter(change => change.before && change.after).length;
    const removed = changes.filter(change => !change.after).length;
    const lastAction = !changes.length && draft.importReceipt?.changes?.length ? draft.importReceipt : null;
    draft.importReceipt = {
      id:crypto.randomUUID(), source:recipeKey, locale:recipe.locale, added, updated, removed, kept:review,
      changes:lastAction?.changes || changes, previousUndo:!!lastAction,
      wasExample:lastAction ? lastAction.wasExample : !previous || previous.sampleOnly === true,
      exampleRows:lastAction?.exampleRows || (previous?.sampleOnly ? previous.rows : undefined),
    };
  }
  return saveDraft(key, draft);
}

// Plan imports share the worksheet's stable row IDs, source quantities and shopping state.
export function planImport(lines, plan, locale) {
  const recipeKey = plan + ':' + locale;
  const ingredients = lines.map(line => ({...line, id:recipeKey + ':' + line.id}));
  return {lines:ingredients, recipe:{recipeKey, locale, ingredients:[], plan:true}};
}

export function addPlanGroceries(lines, plan, locale) {
  const data = planImport(lines, plan, locale);
  return addRecipeShortages(data.lines, data.recipe);
}

// Ignore absent versus false flags when the worksheet serializes an untouched row.
function rowSignature(row) {
  const source = row.recipeSource || {};
  return JSON.stringify([row.values, !!row.edited, !!row.checked, !!row.picked, row.partial || null,
    row.pricing || null, row.combined || null, row.estimateSource || null, row.demoAmount, source.name,
    source.quantity, source.aisle || '', source.recipeKey, source.ingredientId, source.mealTitle, source.unitLabel]);
}

export function undoListImport(receiptId) {
  const key = worksheetKey('list');
  const sheet = readDraft(key);
  const receipt = sheet?.importReceipt;
  if (!validSheet(sheet, 'list') || !receipt || receipt.id !== receiptId || !Array.isArray(receipt.changes)) return null;
  let preserved = 0;
  for (const change of receipt.changes) {
    const index = sheet.rows.findIndex(row => row.id === change.id);
    if (change.after && (index < 0 || rowSignature(sheet.rows[index]) !== change.after)) {
      preserved++;
      continue;
    }
    if (!change.after && index >= 0) { preserved++; continue; }
    if (index >= 0) {
      if (change.before) sheet.rows[index] = change.before;
      else sheet.rows.splice(index, 1);
    } else if (change.before) sheet.rows.splice(change.index, 0, change.before);
  }
  delete sheet.importReceipt;
  delete sheet.planReview;
  if (receipt.wasExample && !sheet.rows.length) {
    sheet.sampleOnly = true;
    sheet.rows = receipt.exampleRows || [];
  }
  if (sheet.lastPick && !sheet.rows.some(row => row.id === sheet.lastPick.id)) sheet.lastPick = null;
  return saveDraft(key, sheet) ? {preserved} : null;
}

// An unreadable or newer-format draft must survive a transfer from another tool.
export function existingDraft(key, validate) {
  for (const name of ['sessionStorage', 'localStorage']) {
    let raw;
    try { raw = window[name].getItem(key); } catch { continue; }
    if (raw === null) continue;
    try {
      const data = JSON.parse(raw);
      return validate(data) ? data : undefined;
    } catch { return undefined; }
  }
  return null;
}

export function addPacksToEstimate(lines) {
  const saved = existingDraft(tripKey, validTrip);
  if (saved === undefined) return null;
  const next = mergePackEstimate(saved, lines);
  return next && saveDraft(tripKey, next);
}
export const addPackToEstimate = line => addPacksToEstimate([line]);
