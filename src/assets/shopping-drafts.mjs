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
