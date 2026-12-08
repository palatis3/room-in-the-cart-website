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
export function addRecipeShortages(lines, recipe) {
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
      return row.edited || row.checked || row.picked || row.values[2] ||
        row.values[0] !== source.name || row.values[1] !== source.quantity;
    });
    if (!lines.length && !byIngredient.size) return 'unchanged';
    if (draft.lastPick && !draft.rows.some(row => row.id === draft.lastPick.id)) draft.lastPick = null;
  }
  const byId = new Map(draft.rows.map(row => [row.id, row]));
  for (const line of lines) {
    const id = 'recipe:' + line.id;
    const name = line.name.trim();
    const quantity = line.quantity.trim();
    const row = recipe ? byIngredient.get(line.id) : byId.get(id);
    const recipeSource = {...row?.recipeSource, name, quantity};
    if (recipe) Object.assign(recipeSource, {recipeKey, ingredientId:line.id});
    if (!row) {
      if (recipe?.plan && draft.rows.some(existing => existing.recipeSource?.recipeKey !== recipeKey &&
          normalize(existing.values[0]) === normalize(name))) {
        review.push(name + ' · ' + quantity);
        continue;
      }
      const rowId = byId.has(id) ? 'recipe:' + crypto.randomUUID() : id;
      draft.rows.push({id:rowId, values: [name, quantity, line.aisle?.trim() || ''], checked:false, recipeSource});
      continue;
    }
    const source = row.recipeSource;
    if (!source) continue; // Preserve an unrelated saved row even if its ID happens to match.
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
    row.recipeSource = recipeSource;
  }
  if (recipe?.plan) {
    // Keep printable blank slots after groceries when a plan arrives on a blank worksheet.
    const written = row => row.checked || row.picked || row.values.some(value => value.trim());
    draft.rows = draft.rows.filter(written).concat(draft.rows.filter(row => !written(row)));
  }
  if (review.length) draft.planReview = review;
  draft.sampleOnly = false;
  return saveDraft(key, draft);
}

// Plan imports share the worksheet's stable row IDs, source quantities and shopping state.
export function addPlanGroceries(lines, plan, locale) {
  const recipeKey = plan + ':' + locale;
  const ingredients = lines.map(line => ({...line, id:recipeKey + ':' + line.id}));
  return addRecipeShortages(ingredients, {recipeKey, locale, ingredients:[], plan:true});
}
