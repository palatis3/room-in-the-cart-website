export function pantryLocations(sheet, rows, fields, t) {
  const select = sheet.querySelector('#pantry-place');
  const presets = Array.from(select.options).slice(1);
  const print = sheet.querySelector('[data-print-guide]');
  const fullLabel = print.textContent;
  const heading = sheet.querySelector('[data-pantry-print-heading]');
  const count = sheet.querySelector('[data-pantry-location-count]');
  const exampleTip = sheet.querySelector('[data-freezer-example]');
  const normalize = text => text.trim().replace(/\s+/g, ' ').toLocaleLowerCase(document.documentElement.lang);
  const currentPlace = () => select.value ? select.selectedOptions[0].text : '';

  function updateCount() {
    const place = currentPlace();
    let foods = 0;
    let hasExample = false;
    for (const row of rows.rows) {
      const example = row.dataset.id?.startsWith('example-') && !row.dataset.edited;
      row.toggleAttribute('data-pantry-example', !!example);
      if (row.hidden || !fields(row)[0].value.trim()) continue;
      if (example) hasExample = true;
      else foods++;
    }
    const label = place || select.options[0].text;
    const message = foods
      ? t(label + ' · ' + foods + (foods === 1 ? ' food' : ' foods'), label + ' · ' + foods + (foods === 1 ? ' alimento' : ' alimentos'))
      : hasExample ? t('Examples only. Enter an amount or replace a food to count it.', 'Solo hay ejemplos. Anota una cantidad o cambia un alimento para contarlo.')
      : place ? t('No foods here yet. Fill in a row or print a blank sheet.', 'Aún no hay alimentos aquí. Llena una fila o imprime la hoja en blanco.')
        : t('No foods added yet.', 'Aún no has agregado alimentos.');
    if (count.textContent !== message) count.textContent = message;
    // Offer one compatible alternative without changing the shopper’s records.
    exampleTip.hidden = select.value !== 'freezer' || !hasExample || foods > 0;
  }

  function refresh() {
    const place = currentPlace();
    const names = new Map(presets.map(option => [normalize(option.text), option.text]));
    const active = normalize(place);
    if (active) names.set(active, place);
    for (const row of rows.rows) {
      const [, , location] = fields(row);
      const label = location.value.trim();
      const key = normalize(label);
      if (label && !names.has(key)) names.set(key, label);
      row.hidden = !!active && key !== active;
    }
    const options = [select.options[0], ...presets];
    const presetKeys = new Set(presets.map(option => normalize(option.text)));
    for (const [key, name] of names) {
      if (!presetKeys.has(key)) options.push(new Option(name, 'custom:' + key));
    }
    const selected = select.value;
    select.replaceChildren(...options);
    select.value = selected;
    sheet.querySelector('[data-place-label]').textContent = select.selectedOptions[0].text;
    heading.textContent = place;
    sheet.toggleAttribute('data-single-place', !!place);
    print.textContent = place ? t('Print this location', 'Imprimir este lugar') : fullLabel;
    updateCount();
  }

  function followFragment() {
    if (location.hash === '#freezer-sheet') select.value = 'freezer';
    if (location.hash === '#worksheet') select.value = '';
    refresh();
  }
  select.addEventListener('change', () => {
    const url = new URL(location.href);
    if (select.value === 'freezer') url.hash = 'freezer-sheet';
    else if (url.hash === '#freezer-sheet') url.hash = 'worksheet';
    if (url.href !== location.href) history.replaceState(history.state, '', url);
    refresh();
  });
  rows.addEventListener('change', refresh);
  window.addEventListener('hashchange', followFragment);
  sheet.querySelector('[data-pantry-location-controls]').hidden = false;
  followFragment();
  return {currentPlace, refresh, updateCount};
}
