// Match only cooking states and units the local dinner catalog actually uses.
const blackBeans = /^(?:black beans?|frijol(?:es)? negr[oa]s?)$/i;

export function needsBeanChoice(name) {
  return blackBeans.test(name.trim().replace(/\s+/g, ' '));
}

export function beanFormChoices(locale) {
  return locale === 'es-MX'
    ? [['', 'Elegir'], ['cooked', 'Cocidos (g)'], ['dry', 'Secos'], ['other', 'Otro']]
    : [['', 'Choose'], ['canned', '15 oz cans'], ['dry', 'Dry'], ['other', 'Other']];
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
  const hint = document.createElement('span');
  hint.textContent = es ? 'Anota los gramos ya escurridos.' : 'Count the 15 oz cans, including any set aside.';
  const showUnit = () => { hint.hidden = select.value !== (es ? 'cooked' : 'canned'); };
  select.addEventListener('change', showUnit);
  showUnit();
  label.append(select, hint);
  name.closest('td').append(label);
}
