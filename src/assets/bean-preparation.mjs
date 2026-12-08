// Match only cooking states and units the local dinner catalog actually uses.
const blackBeans = /^(?:black beans?|frijol(?:es)? negr[oa]s?)$/i;

export function needsBeanChoice(name) {
  return blackBeans.test(name.trim().replace(/\s+/g, ' '));
}

export function beanFormChoices(locale) {
  return locale === 'es-MX'
    ? [['', 'Elegir'], ['cooked', 'Cocidos y escurridos (gramos)'], ['dry', 'Secos'], ['other', 'Otra preparación o no sé']]
    : [['', 'Choose'], ['canned', 'Cooked, in 15 oz cans'], ['dry', 'Dry'], ['other', 'Another form or unsure']];
}

export function refreshBeanChoice(row, locale, value = '') {
  const name = row.querySelector('input[type=text]');
  let label = row.querySelector('[data-bean-choice]');
  if (!needsBeanChoice(name.value)) {
    label?.remove();
    return;
  }
  if (label) return;
  const es = locale === 'es-MX';
  label = document.createElement('label');
  label.dataset.beanChoice = '';
  label.append(es ? '¿Cómo están tus frijoles?' : 'What kind of beans do you have?');
  const select = document.createElement('select');
  for (const [key, text] of beanFormChoices(locale)) select.add(new Option(text, key));
  select.value = [...select.options].some(option => option.value === value) ? value : '';
  label.append(select);
  name.closest('td').append(label);
}
