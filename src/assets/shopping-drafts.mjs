import {applyCombination, contribution, obsoleteParts, removeContribution, retainedIngredientIds} from './list-quantities.mjs';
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
  const before = decisions && previous ? {rows:structuredClone(previous.rows), sampleOnly:previous.sampleOnly, lastPick:previous.lastPick} : null;
  const draft = previous && previous.sampleOnly !== true ? previous : {...previous, rows: [], lastPick:null};
  delete draft.planReview;
  const review = [];
  const skippedDinners = [];
  const normalize = value => value.trim().normalize('NFC').replace(/\s+/g, ' ').toLowerCase();
  const recipeKey = recipe && (recipe.recipeKey || JSON.stringify([recipe.locale, recipe.name.trim().normalize('NFC')]));
  const byIngredient = new Map();
  if (recipe) {
    // Older transfers stored the locale and ingredient ID but no recipe name.
    // Keep recognized row IDs so prices already entered in the estimator survive.
    const legacyIngredients = new Map(recipe.ingredients.map(item => ['recipe:' + recipe.locale + ':' + item.id, item]));
    const needed = retainedIngredientIds(lines, recipe);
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
    const withdrawals = decisions ? obsoleteParts(draft.rows,recipeKey,needed) : [];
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
      // Only an exact recipe/ingredient match can point back to a particular saved row.
      if (row && recipeKey?.startsWith('dinner:')) skippedDinners.push({id:row.id, quantity});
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
    if (recipeKey === 'monthly:es-MX') recipeSource.locale = recipe.locale;
    if (line.unitLabel) recipeSource.unitLabel = line.unitLabel;
    if (typeof line.mealTitle === 'string') recipeSource.mealTitle = line.mealTitle;
    if (Number.isInteger(line.mealServings)) recipeSource.mealServings = line.mealServings;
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
    draft.importReceipt = listTransferReceipt(before,draft,recipeKey,recipe.locale,review);
    if (skippedDinners.length) draft.importReceipt.skippedDinners = skippedDinners;
  }
  return saveDraft(key, draft);
}

// Compare the actual destination rows so a price-only return and a new grocery each undo their own change.
export function listTransferReceipt(previous, draft, source, locale, kept = []) {
  const wasExample = !previous || previous.sampleOnly === true;
  const before = previous?.rows || [];
  // A transfer replaces an untouched sample unless the shopper returned its rows from the estimator.
  const sampleIds = wasExample && source === 'estimate' ? new Set(before.map(row => row.id)) : null;
  const compareExample = sampleIds && draft.rows.some(row => sampleIds.has(row.id));
  const oldRows = new Map((wasExample && !compareExample ? [] : before).map((row,index) => [row.id,{row,index}]));
  const changes = [];
  const affectedIds = [];
  for (const row of draft.rows) {
    const old = oldRows.get(row.id);
    const after = rowSignature(row);
    if (!old || rowSignature(old.row) !== after) {
      const change = {id:row.id, before:old?.row, index:old?.index, after};
      if (source === 'estimate' && old) change.purchaseAfter = purchaseSignature(row);
      changes.push(change);
      if (!old || JSON.stringify(row.pricing || null) !== JSON.stringify(old.row.pricing || null)) affectedIds.push(row.id);
    }
    oldRows.delete(row.id);
  }
  for (const [id,old] of oldRows) changes.push({id,before:old.row,index:old.index});
  const lastAction = !changes.length && draft.importReceipt?.changes?.length ? draft.importReceipt : null;
  return {
    id:crypto.randomUUID(), source, locale, kept, affectedIds,
    added:changes.filter(change => !change.before).length,
    updated:changes.filter(change => change.before && change.after).length,
    removed:changes.filter(change => !change.after).length,
    changes:lastAction?.changes || changes, previousUndo:!!lastAction,
    undoSource:lastAction ? lastAction.undoSource || (!lastAction.previousUndo && lastAction.source) : source,
    previousPick:lastAction?.previousPick || (previous?.lastPick && !draft.lastPick ? previous.lastPick : undefined),
    wasExample:lastAction ? lastAction.wasExample : wasExample,
    exampleRows:lastAction?.exampleRows || (previous?.sampleOnly ? before : undefined),
  };
}

export function affectedGroceryIds(receipt) {
  if (Array.isArray(receipt.affectedIds)) return receipt.affectedIds;
  // Earlier receipts stored returned prices in the purchase snapshot.
  return receipt.changes.filter(change => {
    if (!change.after) return false;
    if (!change.before) return true;
    if (!change.purchaseAfter) return false;
    try {
      const returned = JSON.parse(change.purchaseAfter);
      return Array.isArray(returned) && JSON.stringify(returned[2]) !== JSON.stringify(change.before.pricing || null);
    } catch { return false; }
  }).map(change => change.id);
}

function purchaseSignature(row) {
  return JSON.stringify([row.values[0],row.values[1],row.pricing || null,row.estimateSource || null]);
}

// Plan imports share the worksheet's stable row IDs, source quantities and shopping state.
export function planImport(lines, plan, locale) {
  // The Mexico household worksheet predates the English translation. Both edit the same plan.
  const recipeKey = plan + ':' + (plan === 'monthly' ? 'es-MX' : locale);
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
    source.quantity, source.aisle || '', source.recipeKey, source.ingredientId, source.mealTitle, source.unitLabel, ...(source.mealServings ? [source.mealServings] : [])]);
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
      // An aisle edit or pick after a price return can coexist with restoring the earlier purchase.
      const current = sheet.rows[index];
      if (current && change.before && change.purchaseAfter === purchaseSignature(current) &&
          (!(current.partial || current.picked) || change.before.values[1] === current.values[1])) {
        current.values[0] = change.before.values[0];
        current.values[1] = change.before.values[1];
        current.pricing = change.before.pricing;
        current.estimateSource = change.before.estimateSource;
      }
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
  const restoredExample = receipt.exampleRows && receipt.exampleRows.length === sheet.rows.length &&
    receipt.exampleRows.every((row,index) => row.id === sheet.rows[index].id && rowSignature(row) === rowSignature(sheet.rows[index]));
  if (receipt.wasExample && (!sheet.rows.length || restoredExample)) {
    sheet.sampleOnly = true;
    sheet.rows = receipt.exampleRows || [];
  }
  if (!preserved && !sheet.lastPick && receipt.previousPick && sheet.rows.some(row => row.id === receipt.previousPick.id)) {
    sheet.lastPick = receipt.previousPick;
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
