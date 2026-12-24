// The complete method remains on the printed and script-free page.
const es = document.documentElement.lang.startsWith('es');
const t = (en, mx) => es ? mx : en;

function cookingMode() {
  const open = document.querySelector('[data-cook-open]');
  const dialog = document.getElementById('cook-view');
  const steps = [...document.querySelectorAll('#cook-method .cook-step-text')];
  if (!dialog?.showModal || !steps.length) return;
  const back = dialog.querySelector('[data-cook-back]');
  const next = dialog.querySelector('[data-cook-next]');
  const count = dialog.querySelector('[data-cook-count]');
  const rate = dialog.querySelector('[data-cook-rate]');
  const feedback = document.querySelector('[data-recipe-feedback]');
  const current = dialog.querySelector('#cook-current');
  let index = 0;
  function show(i) {
    index = i;
    count.textContent = t(`Step ${i + 1} of ${steps.length}`, `Paso ${i + 1} de ${steps.length}`);
    current.textContent = steps[i].textContent;
    next.textContent = i === steps.length - 1 ? t('Done', 'Listo') : t('Next', 'Siguiente');
    rate.hidden = i !== steps.length - 1 || feedback.hidden;
    if (!i && back === document.activeElement) next.focus();
    back.disabled = !i;
  }
  function positionStep() {
    // Keep the new instruction in view on short screens or at large text sizes.
    if (dialog.scrollHeight > dialog.clientHeight) {
      count.focus({preventScroll:true});
      const room = dialog.clientHeight - count.offsetTop - count.offsetHeight;
      dialog.scrollTop = room < 120 ? Math.max(0, count.offsetTop - 14) : 0;
    }
  }
  open.hidden = false;
  open.addEventListener('click', () => {
    show(0);
    dialog.returnValue = '';
    dialog.showModal();
    positionStep();
  });
  back.addEventListener('click', () => { show(index - 1); positionStep(); });
  next.addEventListener('click', () => {
    if (index + 1 === steps.length) dialog.close();
    else { show(index + 1); positionStep(); }
  });
  dialog.querySelector('[data-cook-close]').addEventListener('click', () => dialog.close());
  rate.addEventListener('click', () => dialog.close('rate'));
  dialog.addEventListener('close', () => {
    // Finishing never sends a score or checks the cooking confirmation.
    if (dialog.returnValue === 'rate' && !feedback.hidden) {
      feedback.querySelector('details').open = true;
      feedback.querySelector('summary').focus({preventScroll:true});
      feedback.scrollIntoView({block:'start',behavior:'instant'});
      return;
    }
    open.focus({preventScroll:true});
    open.scrollIntoView({block:'nearest',behavior:'instant'});
  });
}

function enableChapters() {
  const player = document.querySelector('#cook-video');
  const back = document.querySelector('[data-cook-return]');
  if (!player?.canPlayType('video/mp4') || !back) return;
  let start = null;
  function seek() {
    if (start === null || !player.readyState) return;
    player.currentTime = start;
    start = null;
  }
  player.addEventListener('loadedmetadata', seek);
  const controls = [...document.querySelectorAll('#cook-method [data-cook-at]')];
  function fallback() {
    for (const control of controls) control.hidden = true;
  }
  player.addEventListener('error', fallback);
  controls.forEach((control, index) => {
    control.hidden = false;
    control.addEventListener('click', () => {
      start = Number(control.dataset.cookAt);
      const item = control.closest('li');
      back.href = '#' + item.id;
      back.textContent = t('Return to step ', 'Volver al paso ') + (index + 1);
      back.hidden = false;
      seek();
      // Start within the original gesture. On a first play, metadata can arrive
      // later. Native video controls remain available if playback is declined.
      player.play().catch(() => {});
      player.focus({preventScroll:true});
      player.scrollIntoView({block:'center', behavior:'instant'});
    });
  });
  back.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    player.pause();
    start = null;
  });
}
enableChapters();

const printRecipe = document.querySelector('[data-print-recipe]');
if (typeof window.print === 'function') {
  printRecipe.hidden = false;
  printRecipe.addEventListener('click', () => window.print());
}
cookingMode();

// One optional, editable rating per browser for this recipe across translations.
// Never send a token to fetch totals. Never count a click as a recommendation.
async function ratings() {
  if (location.origin !== 'https://roominthecart.com') return;
  const box = document.querySelector('[data-recipe-feedback]');
  const editor = box.querySelector('details');
  const form = box.querySelector('form');
  const remove = box.querySelector('[data-rating-remove]');
  const submit = form.querySelector('[type=submit]');
  const status = box.querySelector('[data-rating-status]');
  const average = box.querySelector('[data-ratings-average]');
  const script = document.getElementById('recipe-data');
  const key = 'ritc.rating.tomato-eggs.v1';

  function render({count, sum}) {
    if (!Number.isSafeInteger(count) || count < 0 || !Number.isSafeInteger(sum) ||
        sum < count || sum > 5 * count) throw new Error('Invalid ratings');
    const recipe = JSON.parse(script.textContent);
    if (count > 0) {
      const value = Math.round(sum / count * 10) / 10;
      const total = t(count === 1 ? 'rating' : 'ratings', count === 1 ? 'calificación' : 'calificaciones');
      average.textContent = `★ ${value.toFixed(1)} ${t('out of', 'de')} 5 · ${count} ${total}`;
      recipe.aggregateRating = {
        '@type':'AggregateRating', ratingValue:value, ratingCount:count, bestRating:5, worstRating:1
      };
    } else {
      average.textContent = t('No ratings yet.', 'Aún no hay calificaciones.');
      delete recipe.aggregateRating;
    }
    script.textContent = JSON.stringify(recipe);
  }

  async function sync(vote) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch('/_ratings/tomato-eggs', {
        credentials:'omit', mode:'same-origin', redirect:'error', referrerPolicy:'origin',
        signal:controller.signal, cache:'no-store',
        ...(vote && {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(vote)})
      });
      if (!response.ok) throw new Error(String(response.status));
      render(await response.json());
    } finally {
      clearTimeout(timer);
    }
  }

  function code() {
    const value = localStorage.getItem(key);
    return /^[0-9a-f]{64}$/.test(value) ? value : null;
  }
  function showActions() {
    let existing = false;
    try { existing = Boolean(code()); } catch { /* Storage is optional for reading. */ }
    remove.hidden = !existing;
    submit.textContent = existing ? t('Update rating', 'Actualizar calificación') : t('Submit rating', 'Enviar calificación');
  }

  let busy = false;
  async function change(rating) {
    if (busy) return;
    let token, created = false;
    try {
      token = code();
      if (!token && rating === null) {
        showActions();
        status.textContent = t('This browser no longer has your code.', 'Este navegador ya no tiene tu código.');
        return;
      }
      if (!token) {
        created = true;
        token = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2,'0')).join('');
        // Save first so even an interrupted request can be retried or withdrawn.
        localStorage.setItem(key, token);
        if (code() !== token) throw new Error('Storage unavailable');
      }
    } catch {
      status.textContent = t('Allow site storage in this browser to manage your rating.',
        'Permite guardar datos del sitio en este navegador para administrar tu calificación.');
      return;
    }
    busy = true;
    const focus = document.activeElement;
    const controls = [...form.elements];
    controls.forEach(control => { control.disabled = true; });
    status.textContent = t('Saving…', 'Guardando…');
    try {
      await sync({token, rating});
      if (rating === null) {
        try { if (code() === token) localStorage.removeItem(key); } catch { /* Removed on the server. */ }
        status.textContent = t('Your rating was removed.', 'Eliminamos tu calificación.');
      } else {
        status.textContent = t(`Thank you. You rated this recipe ${rating} out of 5.`,
          `Gracias. Calificaste esta receta con ${rating} de 5.`);
      }
      form.reset();
      editor.open = false;
      const summary = editor.querySelector('summary');
      if (document.activeElement === focus || document.activeElement === document.body ||
          editor.contains(document.activeElement)) {
        summary.focus({preventScroll:true});
        summary.scrollIntoView({block:'center',behavior:'instant'});
      }
    } catch (error) {
      // A known rejection cannot have saved this new score. Keep the edit
      // code after a network failure, when the outcome is still uncertain.
      if (created && /^4[0-9]{2}$/.test(error.message)) {
        try { if (code() === token) localStorage.removeItem(key); } catch { /* Read-only storage. */ }
      }
      status.textContent = error.message === '429'
        ? t('Please try again in a minute.', 'Vuelve a intentarlo en un minuto.')
        : t('We couldn’t confirm your change. Please try again.', 'No pudimos confirmar el cambio. Vuelve a intentarlo.');
    } finally {
      busy = false;
      controls.forEach(control => { control.disabled = false; });
      showActions();
      if (editor.open && document.activeElement === document.body && form.contains(focus)) {
        focus.focus();
      }
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (form.reportValidity()) change(Number(form.elements.stars.value));
  });
  remove.addEventListener('click', () => change(null));
  await sync();
  showActions();
  box.hidden = false;
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) showActions();
  });
}

ratings().catch(() => { /* Recipes and cooking mode work even when feedback is unavailable. */ });
