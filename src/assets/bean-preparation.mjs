// Persist the shopper’s choice, even where the other menu uses a different food.
const blackBeans = /^(?:black beans?|frijol(?:es)? negr[oa]s?)$/i;
const clean = name => name.trim().replace(/\s+/g, ' ');

export function needsBeanChoice(name) {
  return blackBeans.test(clean(name));
}
export function preparationKind(name) {
  if (needsBeanChoice(name)) return 'beans';
  if (/^tortillas?$/i.test(clean(name))) return 'tortilla';
  if (/^(?:rice|arroz)$/i.test(clean(name))) return 'rice';
  return '';
}

export function beanFormChoices(locale) {
  return locale === 'es-MX'
    ? [['', 'Elegir'], ['cooked', 'Cocidos (g)'], ['canned', 'Latas de 15 oz'], ['dry', 'Secos'], ['other', 'Otro']]
    : [['', 'Choose'], ['canned', '15 oz cans'], ['cooked', 'Cooked (g)'], ['dry', 'Dry'], ['other', 'Other']];
}

// Anchor an implicit unit before a change could give the same number a different meaning.
// Include set-aside quantities. Explicit units already travel with their numbers.
function retainUnit(row, previous) {
  const suffix = {cooked:'g', canned:'cans', longGrain:'oz', rawRice:'g'}[previous];
  if (!suffix) return;
  const [, amount, , held] = row.querySelectorAll('input[type=text]');
  for (const field of [amount, held]) {
    const next = field.value.trim().replace(/^(\d+(?:[.,]\d+)?|[¼½¾]|[13]\/[24])(?=\s+(?:for|para)\s|$)/i, (_, number) => number + ' ' + (suffix === 'cans' && Number(number) === 1 ? 'can' : suffix));
    if (next !== field.value.trim()) {
      field.value = next;
      field.nextElementSibling.textContent = next;
    }
  }
}

export function refreshBeanChoice(row, locale, value = '', foodForm = '') {
  const name = row.querySelector('input[type=text]');
  const kind = preparationKind(name.value);
  let label = row.querySelector('[data-preparation]');
  if (label && label.dataset.preparation !== kind) {
    retainUnit(row, label.querySelector('select').value);
    label.preparationEvents.abort();
    label.remove();
    label = null;
  }
  if (label || !kind) return;
  const es = locale === 'es-MX';
  const t = (en, mx) => es ? mx : en;
  const definitions = {
    beans: [t('What kind of beans do you have?', '¿Cómo están tus frijoles?'), beanFormChoices(locale), value],
    tortilla: [t('Which tortillas?', '¿Qué tortillas tienes?'), [
      ['', t('Choose', 'Elegir')], ['corn', t('Corn', 'De maíz')], ['flour', t('Flour', 'De harina')]], foodForm],
    rice: [t('Which rice?', '¿Qué arroz tienes?'), [
      ['', t('Choose', 'Elegir')], ['longGrain', t('Dry long-grain (oz)', 'Crudo de grano largo (oz)')],
      ['rawRice', t('Dry rice (g)', 'Arroz crudo (g)')], ['ready', t('Cooked', 'Cocido')]], foodForm],
  };
  const [title, options, selected] = definitions[kind];
  label = document.createElement('label');
  label.dataset.preparation = kind;
  label.preparationEvents = new AbortController();
  if (kind === 'beans') label.dataset.beanChoice = '';
  label.append(title);
  const select = document.createElement('select');
  for (const [key, text] of options) select.add(new Option(text, key));
  select.value = options.some(([key]) => key === selected) ? selected : '';
  let previous = select.value;
  const hint = document.createElement('span');
  const showUnit = () => {
    if (previous !== select.value) retainUnit(row, previous);
    previous = select.value;
    const expected = {beans:es ? 'cooked' : 'canned', tortilla:es ? 'corn' : 'flour', rice:es ? 'rawRice' : 'longGrain'}[kind];
    const units = {
      beans:t('Count the 15 oz cans, including any set aside.', 'Anota los gramos ya escurridos.'),
      rice:t('Count dry long-grain rice in ounces.', 'Anota los gramos de arroz crudo.'),
      tortilla:t('The English menu uses flour tortillas.', 'El menú en español usa tortillas de maíz.'),
    };
    hint.textContent = !previous ? t('Choose a type to check dinner ideas.', 'Elige un tipo para buscar cenas.')
      : previous !== expected ? t('Saved, but not used in this menu. ', 'Se guarda, pero este menú no lo usa. ') + units[kind]
      : units[kind];
    if (previous === expected && kind !== 'tortilla') {
      const [,amount,,held] = row.querySelectorAll('input[type=text]');
      const wrong = expected === 'canned' ? /\b(?:g|kg|oz|gramos?)\b/i : expected === 'longGrain' ? /\b(?:g|kg|grams?)\b/i : /\b(?:cans?|latas?|oz)\b/i;
      if ([amount,held].some(field => wrong.test(field.value))) {
        hint.textContent = t('Enter the new amounts. We kept the original units. ', 'Escribe las nuevas cantidades. Conservamos las unidades anteriores. ') + units[kind];
      }
    }
  };
  select.addEventListener('input', showUnit);
  select.addEventListener('change', showUnit);
  for (const field of row.querySelectorAll('input[type=text]')) {
    if (field !== name) field.addEventListener('input', showUnit, {signal:label.preparationEvents.signal});
  }
  showUnit();
  label.append(select, hint);
  name.closest('td').append(label);
}
