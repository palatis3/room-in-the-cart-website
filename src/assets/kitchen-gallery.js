// One timer belongs to the visible gallery. Reading or choosing a story stops rotation.
(() => {
  const gallery = document.querySelector('[data-kitchen-gallery]');
  if (!gallery) return;
  const slides = [...gallery.querySelectorAll('.gallery-slide')];
  const choices = [...gallery.querySelectorAll('[data-scene]')];
  const toggle = gallery.querySelector('[data-rotation]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const delay = 5500;
  gallery.style.setProperty('--scene-time', delay + 'ms');
  let current = 0;
  let playing = !reduced.matches;
  let inView = false;
  let hovering = false;
  let timer;
  let pointerAction;

  function show(index) {
    const next = slides[index];
    const template = next.querySelector('template');
    if (template) template.replaceWith(template.content.cloneNode(true));
    slides[current].hidden = true;
    choices[current].setAttribute('aria-pressed', 'false');
    next.hidden = false;
    choices[index].setAttribute('aria-pressed', 'true');
    current = index;
  }

  function schedule() {
    const running = playing && inView && !hovering && !document.hidden;
    gallery.toggleAttribute('data-rotating', running);
    if (!running) {
      clearTimeout(timer);
      timer = undefined;
      return;
    }
    // Leaving the Play button or a duplicate visibility notification must
    // not restart a countdown already in progress.
    if (timer !== undefined) return;
    timer = setTimeout(() => {
      timer = undefined;
      show((current + 1) % slides.length);
      schedule();
    }, delay);
  }

  function setPlaying(value) {
    playing = value;
    toggle.setAttribute('aria-label', value ? toggle.dataset.pauseName : toggle.dataset.playName);
    toggle.toggleAttribute('data-playing', value);
    schedule();
  }

  // A history traversal may rebuild this document instead of restoring its DOM.
  // Keep only the scene key on this visit, alongside any open screenshot state.
  const returning = choices.findIndex(choice => choice.dataset.scene === history.state?.kitchenPreview);
  if (returning >= 0) {
    playing = false;
    show(returning);
  }

  function remember(scene) {
    if (history.state?.kitchenPreview === scene) return;
    try {
      const state = {...history.state};
      if (scene) state.kitchenPreview = scene;
      else delete state.kitchenPreview;
      history.replaceState(state, '');
    } catch {
      // Browsers can limit history writes. Opening a guide must still work.
    }
  }

  for (const [index, choice] of choices.entries()) {
    choice.addEventListener('click', () => {
      setPlaying(false);
      show(index);
      remember(choice.dataset.scene);
    });
    slides[index].querySelector('.gallery-caption a').addEventListener('click', () => {
      setPlaying(false);
      remember(choice.dataset.scene);
    });
  }
  // Pointer focus precedes click. Remember the action the shopper actually pressed.
  toggle.addEventListener('pointerdown', () => { pointerAction = !playing; });
  toggle.addEventListener('pointercancel', () => { pointerAction = undefined; });
  gallery.addEventListener('focusin', () => setPlaying(false));
  toggle.addEventListener('click', event => {
    const next = event.detail && pointerAction !== undefined ? pointerAction : !playing;
    pointerAction = undefined;
    if (next) hovering = false;
    setPlaying(next);
    remember(next ? undefined : choices[current].dataset.scene);
  });
  gallery.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') { hovering = true; schedule(); }
  });
  gallery.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => setPlaying(false));
  // Measure at most one screen. A tall card can never be 60% visible.
  new IntersectionObserver(entries => {
    const last = entries[entries.length - 1];
    inView = last.isIntersecting && last.intersectionRatio >= 0.6;
    schedule();
  }, { threshold: 0.6 }).observe(gallery.querySelector('.gallery-window'));
  setPlaying(playing);
  toggle.hidden = false;
  gallery.querySelector('.gallery-choices').hidden = false;
  gallery.querySelector('.gallery-direct').hidden = true;
})();
