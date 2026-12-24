// The complete method remains on the printed and script-free page.
const es = document.documentElement.lang.startsWith('es');
const t = (en, mx) => es ? mx : en;

function focusInView(target, block = 'center') {
  target.focus({preventScroll:true});
  target.scrollIntoView({block,behavior:'instant'});
}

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
  function updateRatingLink() {
    rate.hidden = index !== steps.length - 1 || feedback.hidden;
  }
  function show(i) {
    index = i;
    count.textContent = t(`Step ${i + 1} of ${steps.length}`, `Paso ${i + 1} de ${steps.length}`);
    current.textContent = steps[i].textContent;
    next.textContent = i === steps.length - 1 ? t('Done', 'Listo') : t('Next', 'Siguiente');
    updateRatingLink();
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
      focusInView(feedback.querySelector('summary'));
      return;
    }
    open.focus({preventScroll:true});
    open.scrollIntoView({block:'nearest',behavior:'instant'});
  });
  return updateRatingLink;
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
const refreshRatingLink = cookingMode();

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
  const unavailable = document.querySelector('[data-ratings-unavailable]');
  const retry = unavailable.querySelector('[data-ratings-retry]');
  const key = 'ritc.rating.tomato-eggs.v1';
  const pendingKey = key + '.pending';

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

  function saved() {
    const token = localStorage.getItem(key);
    return /^[0-9a-f]{64}$/.test(token) ? { token, pending:localStorage.getItem(pendingKey) } : {};
  }

  function settle(token, state) {
    try {
      if (saved().token !== token) return;
      if (!state.token) localStorage.removeItem(key);
      if (state.pending) localStorage.setItem(pendingKey, state.pending);
      else localStorage.removeItem(pendingKey);
    } catch { /* Storage access can change while a request is in flight. */ }
  }

  function showActions(message = '', uncertain) {
    let token, pending;
    try { ({token, pending} = saved()); } catch { /* Storage is optional for reading. */ }
    remove.hidden = !token;
    remove.textContent = t('Remove my rating', 'Eliminar mi calificación');
    if (pending === 'save') {
      submit.textContent = t('Send rating again', 'Volver a enviar calificación');
      remove.textContent = t('Remove if saved', 'Eliminar si se guardó');
      message ||= t('We couldn’t confirm your rating. You can send it again or remove it if it was saved.',
        'No pudimos confirmar tu calificación. Puedes volver a enviarla o eliminarla si se guardó.');
    } else if (pending === 'remove') {
      submit.textContent = t('Submit rating', 'Enviar calificación');
      remove.textContent = t('Retry removal', 'Volver a intentar eliminarla');
      message ||= t('We couldn’t confirm removal. You can try removing your rating again.',
        'No pudimos confirmar si se eliminó tu calificación. Puedes volver a intentarlo.');
    } else {
      submit.textContent = token ? t('Update rating', 'Actualizar calificación') : t('Submit rating', 'Enviar calificación');
    }
    // A browser can revoke storage access while a request is in flight.
    // Show the outcome even when its saved marker is no longer readable.
    if (uncertain && !pending) {
      message = uncertain === 'remove'
        ? t('We couldn’t confirm removal.', 'No pudimos confirmar si se eliminó tu calificación.')
        : t('We couldn’t confirm your rating.', 'No pudimos confirmar tu calificación.');
      if (!token) message += t(' This browser can’t access your edit code. A new rating could count twice.',
        ' Este navegador no puede acceder a tu código. Otra calificación podría contar dos veces.');
    }
    status.textContent = message;
  }

  let busy = false;
  async function change(rating) {
    if (busy) return;
    let token, previous;
    try {
      previous = saved();
      token = previous.token;
      if (!token && rating === null) {
        showActions(t('This browser no longer has your code.', 'Este navegador ya no tiene tu código.'));
        return;
      }
      // Mark the attempt before sending, even if navigation interrupts the
      // response. Keep the original code and never store the selected score.
      const action = rating === null ? 'remove' : 'save';
      localStorage.setItem(pendingKey, action);
      if (!token) {
        token = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2,'0')).join('');
        localStorage.setItem(key, token);
      }
      const current = saved();
      if (current.token !== token || current.pending !== action) throw new Error('Storage unavailable');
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
    let message, uncertain;
    try {
      await sync({token, rating});
      settle(token, rating === null ? {} : {token});
      if (rating === null) {
        message = t('Your rating was removed.', 'Eliminamos tu calificación.');
      } else {
        message = t(`Thank you. You rated this recipe ${rating} out of 5.`,
          `Gracias. Calificaste esta receta con ${rating} de 5.`);
      }
      form.reset();
      editor.open = false;
      const summary = editor.querySelector('summary');
      if (document.activeElement === focus || document.activeElement === document.body ||
          editor.contains(document.activeElement)) {
        focusInView(summary);
      }
    } catch (error) {
      // A rejected retry cannot resolve a previous uncertain attempt.
      if (['400','403','404','405','413','415','429'].includes(error.message)) {
        settle(token, previous);
        message = error.message === '429'
          ? t('Please try again in a minute.', 'Vuelve a intentarlo en un minuto.')
          : t('We couldn’t save this change. Please try again.', 'No pudimos guardar este cambio. Vuelve a intentarlo.');
      } else {
        uncertain = rating === null ? 'remove' : 'save';
      }
    } finally {
      busy = false;
      controls.forEach(control => { control.disabled = false; });
      showActions(message, uncertain);
      if (editor.open && form.contains(focus) &&
          (document.activeElement === document.body || document.activeElement === focus)) {
        // At 200% text, a long warning can be taller than the reading area.
        if (focus.hidden || (uncertain && remove.hidden)) focusInView(status, 'start');
        else focus.focus();
      }
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (form.reportValidity()) change(Number(form.elements.stars.value));
  });
  remove.addEventListener('click', () => change(null));
  async function loadTotals() {
    if (retry.hasAttribute('aria-disabled')) return;
    retry.setAttribute('aria-disabled', 'true');
    const notice = unavailable.querySelector('[role=status]');
    const original = notice.textContent;
    if (!unavailable.hidden) notice.textContent = t('Loading ratings…', 'Cargando calificaciones…');
    try {
      await sync();
      showActions();
      const fromRetry = document.activeElement === retry;
      unavailable.hidden = true;
      box.hidden = false;
      refreshRatingLink?.();
      // Focus only after the notice is gone. WebKit can otherwise leave the
      // summary below the viewport when the heading wraps at large text.
      if (fromRetry) focusInView(editor.querySelector('summary'));
    } catch {
      notice.textContent = original;
      unavailable.hidden = false;
    } finally {
      retry.removeAttribute('aria-disabled');
    }
  }
  retry.addEventListener('click', loadTotals);
  window.addEventListener('storage', event => {
    if (!busy && (event.key === key || event.key === pendingKey || event.key === null)) showActions();
  });
  await loadTotals();
}

ratings().catch(() => { /* Recipes and cooking mode work even when feedback is unavailable. */ });
