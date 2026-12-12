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

const places = {one: 2, split: 2, distance: 4, rate: 4, fees: 2, minutes: 2, hourly: 2, available: 2};

export function compareTrips(values) {
  const numbers = {};
  const errors = {};
  for (const [name, digits] of Object.entries(places)) {
    if (name === 'available' && !values.checkWindow) continue;
    if (name === 'hourly' && !values.countTime) continue;
    if (name === 'minutes' && !values.countTime && !values.checkWindow) continue;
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
  const result = {oneStop, twoStops, grocery, driving, travel, cash, time, net, allowance, errors};
  if (values.checkWindow) {
    result.remainingMinutes = numbers.available !== null && minutes !== null ? numbers.available - minutes : null;
  }
  return result;
}

function formatHundredths(value, locale, trimFraction = false) {
  const amount = value < 0n ? -value : value;
  let fraction = String(amount % 100n).padStart(2, '0');
  if (trimFraction) fraction = fraction.replace(/0+$/, '');
  const parts = new Intl.NumberFormat(locale, {minimumFractionDigits: fraction.length, maximumFractionDigits: fraction.length})
    .formatToParts(amount / 100n);
  return parts.map(part => part.type === 'fraction' ? fraction : part.value).join('');
}

export function formatMoney(cents, currency, locale) {
  return (cents < 0n ? '−' : '') + currency + '\u00a0' + formatHundredths(cents, locale);
}

export function enhanceSecondStore(section) {
  const config = JSON.parse(section.querySelector('[data-ss-config]').textContent);
  const {copy, currency, locale} = config;
  const form = section.querySelector('form');
  const fields = form.elements;
  const heading = section.querySelector('[data-ss-heading]');
  const origin = section.querySelector('[data-ss-origin]');
  const note = section.querySelector('[data-ss-note]');
  const timeMath = section.querySelector('[data-ss-time-math]');
  const status = section.querySelector('[data-ss-status]');
  const timeFields = form.querySelector('[data-ss-time-fields]');
  const windowInput = form.querySelector('#ss-window-input');
  const extraMinutes = form.querySelector('[data-ss-extra-minutes]');
  const windowResults = form.querySelectorAll('[data-ss-window-result], [data-ss-window-inline]');
  const reset = form.querySelector('[data-ss-reset]');
  const adjustedRow = section.querySelector('[data-ss-result="net"]').closest('div');
  const formatted = value => formatMoney(value, currency, locale);
  const estimateNote = section.querySelector('[data-ss-estimate]');
  const transfer = /^#estimate=(USD|MXN),(\d+\.\d{2})$/.exec(location.hash);
  const fromEstimate = transfer && transfer[1] === currency && transfer[2].length <= fields.one.maxLength;
  let placement = '';
  if (fromEstimate) {
    for (const name of Object.keys(places)) fields[name].value = '';
    estimateNote.querySelector('[data-ss-amount]').textContent = formatted(scaled(transfer[2], 2));
    fields.one.disabled = fields.split.disabled = fields.complete.disabled = true;
    fields.complete.checked = false;
    fields.countTime.checked = false;
    estimateNote.hidden = false;
  }
  const edited = new Set();
  let timer;

  function statement(value, prefix) {
    const direction = value > 0n ? 'Save' : value < 0n ? 'Loss' : 'Tie';
    return copy[prefix + direction].replace('{value}', formatted(value < 0n ? -value : value));
  }

  function update(announce) {
    const complete = fields.complete.checked;
    const countTime = fields.countTime.checked;
    const checkWindow = fields.checkWindow.checked;
    const values = {complete, countTime, checkWindow};
    for (const name of Object.keys(places)) values[name] = fields[name].value;
    const result = compareTrips(values);
    timeFields.hidden = !countTime;
    fields.hourly.disabled = !countTime;
    windowInput.hidden = !checkWindow;
    fields.available.disabled = !checkWindow;
    extraMinutes.hidden = !countTime && !checkWindow;
    fields.minutes.disabled = extraMinutes.hidden;
    adjustedRow.hidden = !countTime;
    const isDefault = name => fields[name].value === fields[name].defaultValue;
    const sampleCosts = estimateNote.hidden && complete && ['one', 'split', 'distance', 'rate', 'fees'].every(isDefault);
    const example = sampleCosts && countTime && !checkWindow && isDefault('minutes') && isDefault('hourly');
    origin.textContent = example ? copy.example : sampleCosts && checkWindow ? copy.sampleWithWindow : copy.myResult;
    for (const [name, digits] of Object.entries(places)) {
      const error = estimateNote.hidden || edited.has(name) ? result.errors[name] : undefined;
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
    // Award the coins only when the full comparison favors a second stop.
    const feasible = !checkWindow || (result.remainingMinutes !== null && result.remainingMinutes >= 0n);
    const saves = result.net !== null && result.net > 0n && feasible;
    section.querySelector('.savings-basket').dataset.saves = String(saves);
    const cash = result.cash === null ? copy.pendingTitle : statement(result.cash, 'cash');
    heading.textContent = countTime && result.net !== null ? statement(result.net, 'adjusted') : cash;
    timeMath.hidden = !countTime || result.time === null;
    if (!timeMath.hidden) {
      const minutes = scaled(values.minutes, 2);
      const hourly = scaled(values.hourly, 2);
      const formula = copy.timeMath.replace('{minutes}', formatHundredths(minutes, locale, true))
        .replace('{hourly}', formatted(hourly)).replace('{cost}', formatted(result.time));
      timeMath.textContent = minutes * hourly % 6000n === 0n ? formula.replace('≈', '=') : formula;
    }
    if (!complete) note.textContent = copy.incomplete;
    else if (result.cash === null) note.textContent = copy.pending;
    else if (!countTime) note.textContent = copy.cashOnly;
    else if (result.time === null) note.textContent = copy.timePending;
    else note.textContent = cash;
    let windowMessage = '';
    if (checkWindow) {
      const gap = result.remainingMinutes;
      if (gap === null) windowMessage = copy.windowPending;
      else if (gap === 0n) windowMessage = copy.windowExact;
      else windowMessage = (gap < 0n ? copy.windowShort : copy.windowSpare)
        .replace('{gap}', formatHundredths(gap, locale, true));
    }
    if (checkWindow && result.remainingMinutes < 0n && result.cash !== null) {
      note.textContent = [heading.textContent, countTime ? note.textContent : ''].filter(Boolean).join(' ');
      heading.textContent = locale === 'es-MX' ? 'No hay tiempo para la segunda parada.' : 'There isn’t time for the second stop.';
    }
    for (const element of windowResults) {
      element.hidden = !checkWindow;
      element.textContent = windowMessage;
    }
    const signature = [heading.textContent, timeMath.hidden ? '' : timeMath.textContent, note.textContent, windowMessage].filter(Boolean).join(' ');
    if (announce) {
      clearTimeout(timer);
      timer = setTimeout(() => { status.textContent = signature; }, 300);
    }
  }

  form.addEventListener('input', event => {
    if (event.target.name === 'estimateStores') {
      const selected = event.target.value;
      // Reversing the choice swaps both entered totals without erasing edits.
      if (!placement) fields[selected].value = transfer[2];
      else if (selected !== placement) [fields.one.value, fields.split.value] = [fields.split.value, fields.one.value];
      placement = selected;
      fields.one.disabled = fields.split.disabled = fields.complete.disabled = false;
      fields.complete.checked = false;
    }
    edited.add(event.target.name);
    update(true);
  });
  form.addEventListener('submit', event => event.preventDefault());
  reset.addEventListener('click', () => {
    form.reset();
    fields.one.disabled = fields.split.disabled = fields.complete.disabled = false;
    edited.clear();
    estimateNote.hidden = true;
    if (fromEstimate && location.hash.startsWith('#estimate=')) history.replaceState(history.state, '', '#ss-inputs');
    update(true);
  });
  update(false);
  section.querySelectorAll('[data-ss-edit]').forEach(element => { element.hidden = false; });
  section.querySelector('[data-ss-fallback]').hidden = true;
  const start = section.closest('article').querySelector('[data-ss-start]');
  start.href = '#ss-inputs';
  start.firstElementChild.textContent = copy.start;
  section.dataset.enhanced = '';
  if (fromEstimate) {
    // site.js measures the sticky header after this module. Show the heading
    // and transfer note once its scroll padding has been set.
    const showEstimate = () => {
      form.focus({preventScroll:true});
      section.scrollIntoView({block:'start', behavior:'instant'});
    };
    if (document.readyState === 'complete') showEstimate();
    else document.addEventListener('DOMContentLoaded', showEstimate, {once:true});
  }
}

if (typeof document !== 'undefined') {
  const section = document.getElementById('second-store-calculator');
  if (section) enhanceSecondStore(section);
}
