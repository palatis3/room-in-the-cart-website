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
export function addRecipeShortages(lines) {
  if (!Array.isArray(lines) || !lines.length || lines.some(line =>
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
  const draft = previous && previous.sampleOnly !== true ? previous : {rows: []};
  const byId = new Map(draft.rows.map(row => [row.id, row]));
  for (const line of lines) {
    const id = 'recipe:' + line.id;
    const name = line.name.trim();
    const quantity = line.quantity.trim();
    const recipeSource = {name, quantity};
    const row = byId.get(id);
    if (!row) {
      draft.rows.push({id, values: [name, quantity, line.aisle?.trim() || ''], checked:false, recipeSource});
      continue;
    }
    const source = row.recipeSource;
    if (!source) continue; // Preserve an unrelated saved row even if its ID happens to match.
    const nextName = row.values[0] === source.name ? name : row.values[0];
    const nextQuantity = row.values[1] === source.quantity ? quantity : row.values[1];
    if (nextName !== row.values[0] || nextQuantity !== row.values[1]) {
      row.values[0] = nextName;
      row.values[1] = nextQuantity;
      row.checked = false;
      row.picked = false;
      if (draft.lastPick?.id === id) draft.lastPick = null;
    }
    row.recipeSource = recipeSource;
  }
  draft.sampleOnly = false;
  return saveDraft(key, draft);
}
