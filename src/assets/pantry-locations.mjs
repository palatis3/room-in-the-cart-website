export function pantryLocations(sheet, rows, fields, t) {
  const select = sheet.querySelector('#pantry-place');
  const presets = Array.from(select.options).slice(1);
  const print = sheet.querySelector('[data-print-guide]');
  const fullLabel = print.textContent;
  const heading = sheet.querySelector('[data-pantry-print-heading]');
  const count = sheet.querySelector('[data-pantry-location-count]');
  const normalize = text => text.trim().replace(/\s+/g, ' ').toLocaleLowerCase(document.documentElement.lang);
  const currentPlace = () => select.value ? select.selectedOptions[0].text : '';

  function refresh() {
    const place = currentPlace();
    const names = new Map(presets.map(option => [normalize(option.text), option.text]));
    const active = normalize(place);
    if (active) names.set(active, place);
    let foods = 0;
    for (const row of rows.rows) {
      const [food, , location] = fields(row);
      const label = location.value.trim();
      const key = normalize(label);
      if (label && !names.has(key)) names.set(key, label);
      row.hidden = !!active && key !== active;
      if (!row.hidden && food.value.trim()) foods++;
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
    count.textContent = place ? (foods
      ? t(place + ' · ' + foods + (foods === 1 ? ' food' : ' foods'), place + ' · ' + foods + (foods === 1 ? ' alimento' : ' alimentos'))
      : t('No foods here yet. Add a food or print a blank sheet.', 'Aún no hay alimentos aquí. Agrega uno o imprime la hoja en blanco.')) : '';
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
  return {currentPlace, refresh};
}
