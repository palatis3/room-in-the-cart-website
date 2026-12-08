// Accept an ungrouped decimal in either keyboard convention, without floating-point conversion.
function scaled(value, places) {
  const text = String(value ?? '').trim();
  if (!text || text.length > 24 || !/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text)) return null;
  const [whole, fraction = ''] = text.split(/[.,]/);
  if (fraction.length > places) return null;
  return BigInt(whole + fraction.padEnd(places, '0'));
}

function roundCents(numerator, denominator) {
  return (numerator + denominator / 2n) / denominator;
}

const places = {one: 2, split: 2, distance: 4, rate: 4, fees: 2, minutes: 2, hourly: 2};

export function compareTrips(values) {
  const numbers = {};
  const errors = {};
  for (const [name, digits] of Object.entries(places)) {
    if (!values.countTime && (name === 'minutes' || name === 'hourly')) continue;
    numbers[name] = scaled(values[name], digits);
    if (numbers[name] === null) {
      errors[name] = String(values[name] ?? '').trim() ? 'invalid' : 'missing';
    }
  }
  const {one, split, distance, rate, fees, minutes, hourly} = numbers;
  const grocery = values.complete && one !== null && split !== null ? one - split : null;
  // Distance and monetary rate are each scaled by 10^4; express their product in cents.
  const driving = distance !== null && rate !== null ? roundCents(distance * rate, 1_000_000n) : null;
  const travel = driving !== null && fees !== null ? driving + fees : null;
  const oneStop = values.complete ? one : null;
  const twoStops = values.complete && split !== null && travel !== null ? split + travel : null;
  const cash = grocery !== null && travel !== null ? grocery - travel : null;
  const time = !values.countTime ? 0n
    : minutes !== null && hourly !== null ? roundCents(minutes * hourly, 6000n) : null;
  const net = cash !== null && time !== null ? cash - time : null;
  const allowance = grocery !== null && fees !== null ? grocery - fees : null;
  return {oneStop, twoStops, grocery, driving, travel, cash, time, net, allowance, errors};
}

export function formatMoney(cents, currency, locale) {
  const amount = cents < 0n ? -cents : cents;
  const parts = new Intl.NumberFormat(locale, {minimumFractionDigits: 2, maximumFractionDigits: 2})
    .formatToParts(amount / 100n);
  const formatted = parts.map(part => part.type === 'fraction' ? String(amount % 100n).padStart(2, '0') : part.value).join('');
  return (cents < 0n ? '−' : '') + currency + '\u00a0' + formatted;
}

export function enhanceSecondStore(section) {
  const config = JSON.parse(section.querySelector('[data-ss-config]').textContent);
  const {copy, currency, locale} = config;
  const form = section.querySelector('form');
  const fields = form.elements;
  const heading = section.querySelector('[data-ss-heading]');
  const origin = section.querySelector('[data-ss-origin]');
  const note = section.querySelector('[data-ss-note]');
  const status = section.querySelector('[data-ss-status]');
  const timeFields = form.querySelector('[data-ss-time-fields]');
  const reset = form.querySelector('[data-ss-reset]');
  const adjustedRow = section.querySelector('[data-ss-result="net"]').closest('div');
  const formatted = value => formatMoney(value, currency, locale);
  let timer;

  function statement(value, prefix) {
    const direction = value > 0n ? 'Save' : value < 0n ? 'Loss' : 'Tie';
    return copy[prefix + direction].replace('{value}', formatted(value < 0n ? -value : value));
  }

  function update(announce) {
    const complete = fields.complete.checked;
    const countTime = fields.countTime.checked;
    const values = {complete, countTime};
    for (const name of Object.keys(places)) values[name] = fields[name].value;
    const result = compareTrips(values);
    timeFields.hidden = !countTime;
    timeFields.disabled = !countTime;
    adjustedRow.hidden = !countTime;
    const example = complete && countTime && Object.keys(places).every(name => fields[name].value === fields[name].defaultValue);
    origin.textContent = example ? copy.example : copy.myResult;
    for (const [name, digits] of Object.entries(places)) {
      const error = result.errors[name];
      const input = fields[name];
      input.setAttribute('aria-invalid', String(Boolean(error)));
      const message = error === 'missing' ? copy.required
        : error === 'invalid' ? copy.invalid.replace('{digits}', String(digits)) : '';
      section.querySelector('#ss-' + name + '-error').textContent = message;
    }
    for (const key of ['oneStop', 'twoStops', 'grocery', 'travel', 'cash', 'time', 'net', 'allowance']) {
      let value = result[key] === null ? '—' : formatted(result[key]);
      if (key === 'allowance' && result.allowance !== null && result.allowance < 0n) value = copy.noAllowance.replace('{value}', formatted(-result.allowance));
      if (key === 'time' && !countTime) value = copy.timeOff;
      section.querySelector('[data-ss-result="' + key + '"]').textContent = value;
    }
    heading.textContent = result.cash === null ? copy.pendingTitle : statement(result.cash, 'cash');
    if (!complete) note.textContent = copy.incomplete;
    else if (result.cash === null) note.textContent = copy.pending;
    else if (!countTime) note.textContent = copy.cashOnly;
    else if (result.time === null) note.textContent = copy.timePending;
    else note.textContent = statement(result.net, 'adjusted');
    const signature = heading.textContent + ' ' + note.textContent;
    if (announce) {
      clearTimeout(timer);
      timer = setTimeout(() => { status.textContent = signature; }, 300);
    }
  }

  form.addEventListener('input', () => update(true));
  form.addEventListener('submit', event => event.preventDefault());
  reset.addEventListener('click', () => {
    form.reset();
    update(true);
  });
  update(false);
  section.querySelectorAll('[data-ss-edit]').forEach(element => { element.hidden = false; });
  section.querySelector('[data-ss-fallback]').hidden = true;
  const start = section.closest('article').querySelector('[data-ss-start]');
  start.href = '#ss-inputs';
  start.firstElementChild.textContent = copy.start;
  section.dataset.enhanced = '';
}

if (typeof document !== 'undefined') {
  const section = document.getElementById('second-store-calculator');
  if (section) enhanceSecondStore(section);
}
