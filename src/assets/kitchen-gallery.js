// One timer belongs to the visible gallery. Reading or choosing a story stops rotation.
(() => {
  const gallery = document.querySelector('[data-kitchen-gallery]');
  if (!gallery) return;
  const slides = [...gallery.querySelectorAll('.gallery-slide')];
  const choices = [...gallery.querySelectorAll('[data-scene]')];
  const toggle = gallery.querySelector('[data-rotation]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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
    clearTimeout(timer);
    const running = playing && inView && !hovering && !document.hidden;
    gallery.toggleAttribute('data-rotating', running);
    if (!running) return;
    timer = setTimeout(() => {
      show((current + 1) % slides.length);
      schedule();
    }, 9000);
  }

  function setPlaying(value) {
    playing = value;
    toggle.setAttribute('aria-label', value ? toggle.dataset.pauseName : toggle.dataset.playName);
    toggle.querySelector('[data-rotation-text]').textContent = value ? toggle.dataset.pause : toggle.dataset.play;
    toggle.querySelector('[data-rotation-icon]').textContent = value ? 'Ⅱ' : '▷';
    schedule();
  }

  for (const [index, choice] of choices.entries()) {
    choice.addEventListener('click', () => {
      setPlaying(false);
      show(index);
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
  });
  gallery.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') { hovering = true; schedule(); }
  });
  gallery.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => setPlaying(false));
  new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.6;
    schedule();
  }, { threshold: 0.6 }).observe(gallery.querySelector('.gallery-stage'));
  gallery.querySelector('.gallery-play').hidden = false;
  gallery.querySelector('.gallery-choices').hidden = false;
  setPlaying(playing);
  gallery.querySelector('.gallery-direct').hidden = true;
})();
