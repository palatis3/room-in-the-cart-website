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
  const decision = form.querySelector('[data-ss-decision]');
  const windowResults = form.querySelectorAll('[data-ss-window-result], [data-ss-window-inline]');
  const reset = form.querySelector('[data-ss-reset]');
  const adjustedRow = section.querySelector('[data-ss-result="net"]').closest('div');
  const formatted = value => formatMoney(value, currency, locale);
  const estimateNote = section.querySelector('[data-ss-estimate]');
  const examples = section.querySelector('[data-ss-example]');
  const ownPrices = section.querySelector('[data-ss-own]');
  const localChoice = form.querySelector('[data-ss-packs]');
  const packWarning = form.querySelector('[data-ss-no-packs]');
  const feeLink = form.querySelector('[data-ss-fees-link]');
  const totalWithTime = form.querySelector('[data-ss-adjusted-total]');
  const fromPacks = location.hash === '#compare-packs';
  const tripMath = form.querySelector('[data-ss-trip-math]');
  const checkLink = form.querySelector('[data-ss-check-link]');
  const checkNote = form.querySelector('#ss-confirm-note');
  const extra = form.querySelector('[data-ss-extra]');
  let offers, leftovers;
  let confirmationRequested = false;
  if (fromPacks) {
    // A copied link or a blocked storage request must never imply that
    // this calculator's example is the shopper's pack comparison.
    const key = 'roominthecart:compare-stops:v1';
    try {
      const pending = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if (pending?.currency === currency && Array.isArray(pending.amounts) &&
          pending.amounts.length === 3 && pending.amounts.every(value =>
            typeof value === 'string' && value.length <= fields.one.maxLength && /^\d+\.\d{2}$/.test(value))) {
        offers = pending.amounts;
        if (Array.isArray(pending.leftovers) && pending.leftovers.length === 3 &&
            pending.leftovers.every(text => typeof text === 'string' && text.length <= 68 &&
              /^[≈\d,.\s]+[\p{L}. ]+$/u.test(text))) leftovers = pending.leftovers;
      }
    } catch { /* The editable blank form remains usable. */ }
  }
  const transfer = /^#estimate=(USD|MXN),(\d+\.\d{2})(,sample)?$/.exec(location.hash);
  const fromEstimate = transfer && transfer[1] === currency && transfer[2].length <= fields.one.maxLength;
  const edited = new Set();
  function usePersonalAmounts() {
    examples.hidden = true;
    for (const name of Object.keys(places)) {
      if (!edited.has(name)) fields[name].value = '';
    }
    if (!edited.has('complete')) fields.complete.checked = false;
    if (!edited.has('countTime') && !edited.has('hourly')) fields.countTime.checked = false;
  }
  let placement = '';
  let includesExample = Boolean(fromEstimate && transfer[3]);
  if (fromEstimate) {
    usePersonalAmounts();
    if (includesExample) {
      const legend = estimateNote.querySelector('legend');
      legend.prepend(locale === 'es-MX' ? 'Incluye productos de ejemplo. ' : 'Includes sample items. ');
    }
    estimateNote.querySelector('[data-ss-amount]').textContent = formatted(scaled(transfer[2], 2));
    fields.one.disabled = fields.split.disabled = fields.complete.disabled = true;
    estimateNote.hidden = false;
  } else if (fromPacks) {
    usePersonalAmounts();
    if (offers) {
      localChoice.hidden = false;
      localChoice.querySelectorAll('[data-ss-price]').forEach((node,i) =>
        node.textContent = formatted(scaled(offers[i],2)));
      localChoice.querySelector('[data-ss-mix]').textContent = formatted(scaled(offers[2],2));
      // Compare leftovers before choosing a store. A changing count here
      // used to push the next inputs out from under the shopper's finger.
      if (leftovers) {
        const names = locale === 'es-MX' ? ['Solo A', 'Solo B', 'Dos tiendas'] : ['Only A', 'Only B', 'Two stores'];
        extra.textContent = copy.extra;
        leftovers.forEach((amount,i) => {
          const item = document.createElement('span');
          item.textContent = names[i] + ': ' + amount;
          extra.append(' · ', item);
        });
      }
      fields.split.value = offers[2];
      fields.one.disabled = fields.complete.disabled = true;
    } else packWarning.hidden = false;
  }
  let timer;

  function statement(value, prefix) {
    const direction = value > 0n ? 'Save' : value < 0n ? 'Loss' : 'Tie';
    return copy[prefix + direction].replace('{value}', formatted(value < 0n ? -value : value));
  }

  function update(announce) {
    ownPrices.hidden = examples.hidden;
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
    const sampleCosts = !examples.hidden && complete && ['one', 'split', 'distance', 'rate', 'fees'].every(isDefault);
    const example = sampleCosts && countTime && !checkWindow && isDefault('minutes') && isDefault('hourly');
    origin.textContent = includesExample ? copy.mixedExample : examples.hidden ? copy.myResult :
      example ? copy.example : sampleCosts && checkWindow ? copy.sampleWithWindow : copy.mixedExample;
    for (const [name, digits] of Object.entries(places)) {
      const error = !examples.hidden || edited.has(name) ? result.errors[name] : undefined;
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
    totalWithTime.hidden = !countTime || result.time === null || result.twoStops === null;
    totalWithTime.textContent = totalWithTime.hidden ? '' :
      (locale === 'es-MX' ? 'Dos paradas con tu tiempo incluido · ' : 'Two stops including your time · ') +
      formatted(result.twoStops + result.time);
    const needsFees = complete && result.grocery !== null && result.driving !== null && !!result.errors.fees;
    feeLink.hidden = !needsFees;
    const canConfirm = !fields.complete.disabled && !result.errors.one && !result.errors.split;
    const needsConfirmation = canConfirm && !complete;
    checkLink.hidden = !needsConfirmation;
    if (!needsConfirmation) confirmationRequested = false;
    checkNote.hidden = !confirmationRequested;
    if (confirmationRequested) fields.complete.setAttribute('aria-describedby', checkNote.id);
    else fields.complete.removeAttribute('aria-describedby');
    const option = fields.localPack.value;
    const originalTotals = !localChoice.hidden && (!option || values.one === offers[option]) && values.split === offers[2];
    form.querySelector('[data-ss-pack-link]').hidden = localChoice.hidden || !!option;
    form.querySelector('[data-ss-rounding]').hidden = !originalTotals;
    extra.hidden = !originalTotals || !leftovers;
    Array.from(extra.children).forEach((item,i) => item.classList.toggle('ss-chosen-pack', String(i) === option));
    tripMath.hidden = result.travel === null;
    tripMath.textContent = tripMath.hidden ? '' : copy.drive.replace('{distance}', values.distance.trim())
      .replace('{rate}', currency + ' ' + values.rate.trim()).replace('{fees}', formatted(scaled(values.fees,2))) +
      ' = ' + formatted(result.travel);
    if (fields.complete.disabled) note.textContent = copy.chooseTotals;
    else if (!canConfirm) note.textContent = copy.enterTotals;
    else if (!complete) note.textContent = copy.incomplete;
    else if (needsFees) note.textContent = copy.feesMissing;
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
    // In the phone layout the breakdown can sit a whole screen above
    // the fees. Repeat the same decision with its price source near the edit.
    decision.hidden = !edited.size || result.net === null || (checkWindow && result.remainingMinutes === null);
    decision.textContent = decision.hidden ? '' : origin.textContent + ' · ' + heading.textContent;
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
    if (event.target.name === 'localPack' && offers) {
      fields.one.value = offers[event.target.value];
      fields.one.disabled = fields.complete.disabled = false;
      fields.complete.checked = false;
    }
    if (event.target.name === 'estimateStores') {
      const selected = event.target.value;
      // Reversing the choice swaps both entered totals without erasing edits.
      if (!placement) fields[selected].value = transfer[2];
      else if (selected !== placement) [fields.one.value, fields.split.value] = [fields.split.value, fields.one.value];
      placement = selected;
      fields.one.disabled = fields.split.disabled = fields.complete.disabled = false;
      fields.complete.checked = false;
    }
    if (placement && event.target.name === placement) includesExample = false;
    edited.add(event.target.name);
    // Adjusting one sample value keeps the worked example, explicitly labeled.
    // Entering both of your own totals drops every untouched sample assumption.
    if (!examples.hidden && edited.has('one') && edited.has('split')) usePersonalAmounts();
    update(true);
  });
  // Asking for the result must point to the missing confirmation instead
  // of asking for a second copy of prices that are already complete.
  form.querySelector('.ss-actions a').addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        checkLink.hidden) return;
    event.preventDefault();
    confirmationRequested = true;
    update(true);
    fields.complete.focus({preventScroll:true});
    fields.complete.closest('label').scrollIntoView({block:'center', behavior:'instant'});
  });
  form.addEventListener('submit', event => event.preventDefault());
  reset.addEventListener('click', () => {
    form.reset();
    fields.one.disabled = fields.split.disabled = fields.complete.disabled = false;
    edited.clear();
    examples.hidden = false;
    estimateNote.hidden = localChoice.hidden = packWarning.hidden = true;
    placement = '';
    includesExample = false;
    if (location.hash === '#compare-packs') history.replaceState(history.state, '', '#ss-inputs');
    if (fromEstimate && location.hash.startsWith('#estimate=')) history.replaceState(history.state, '', '#ss-inputs');
    update(true);
  });
  update(false);
  section.querySelectorAll('[data-ss-edit]').forEach(element => { element.hidden = false; });
  section.querySelector('[data-ss-fallback]').hidden = true;
  const start = section.closest('article').querySelector('[data-ss-start]');
  function startPersonalTrip() {
    if (examples.hidden) return;
    usePersonalAmounts();
    update(true);
  }
  start.addEventListener('click', event => {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) startPersonalTrip();
  });
  // The tools menu lands below the hero. Offer the same starting point
  // there without clearing any amount the shopper has already typed.
  ownPrices.addEventListener('click', () => {
    startPersonalTrip();
    const target = edited.has('one') ? fields.split : fields.one;
    target.focus({preventScroll:true});
    target.closest('.ss-pair').scrollIntoView({block:'nearest',behavior:'instant'});
  });
  start.href = '#ss-inputs';
  start.firstElementChild.textContent = copy.start;
  section.dataset.enhanced = '';
  if (fromEstimate || fromPacks) {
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
