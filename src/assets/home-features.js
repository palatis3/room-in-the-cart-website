(() => {
  const section = document.querySelector('[data-feature-slider]');
  if (!section) return;

  const track = section.querySelector('.hf-track');
  const slides = [...track.children];
  const controls = section.querySelector('.hf-controls');
  const buttons = [...controls.querySelectorAll('button')];
  const position = section.querySelector('[data-position]');
  const example = controls.querySelector('[data-example]');
  const jars = controls.querySelectorAll('.k-shelf i');
  const status = section.querySelector('[data-hf-status]');
  let current = 0;
  let scheduled = 0;
  let interacted = false;

  function loadCapture(slide) {
    const template = slide.querySelector('template');
    if (template) template.replaceWith(template.content.cloneNode(true));
  }

  function showPosition(index, announce) {
    if (index !== current && slides[current].contains(document.activeElement)) {
      track.focus({ preventScroll: true });
    }
    slides.forEach((slide, number) => { slide.inert = number !== index; });
    current = index;
    example.selectedIndex = index;
    jars.forEach((jar, slot) => { jar.hidden = slot > index; });
    position.textContent = (index + 1) + ' / ' + slides.length;
    buttons[0].setAttribute('aria-disabled', String(index === 0));
    buttons[1].setAttribute('aria-disabled', String(index === slides.length - 1));
    if (announce) {
      if (interacted) history.replaceState(history.state, '', '#' + slides[index].id);
      status.textContent = [index + 1, status.dataset.of, slides.length, '·', slides[index].querySelector('h3').textContent].join(' ');
    }
  }

  function scrollToSlide(index, animate, announce = animate) {
    if (index < 0 || index >= slides.length) return;
    loadCapture(slides[index]);
    const left = slides[index].offsetLeft - slides[0].offsetLeft;
    const smooth = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left, behavior: smooth ? 'smooth' : 'instant' });
    showPosition(index, announce);
  }

  function readScroll() {
    const stride = slides[1].offsetLeft - slides[0].offsetLeft;
    if (!stride) return;
    const index = Math.min(slides.length - 1, Math.max(0, Math.round(track.scrollLeft / stride)));
    if (index !== current) showPosition(index, true);
  }

  section.dataset.ready = '';
  // A horizontal lazy image can be inside the browser's preload margin even
  // when it is several slides away. Insert each capture as its card appears.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          loadCapture(entry.target);
          observer.unobserve(entry.target);
        }
      }
    }, { root: track });
    slides.filter(slide => slide.querySelector('template')).forEach(slide => observer.observe(slide));
  } else {
    slides.forEach(loadCapture);
  }
  controls.hidden = false;
  track.tabIndex = 0;
  track.setAttribute('role', 'group');
  track.setAttribute('aria-labelledby', 'hf-title');
  example.addEventListener('change', () => {
    interacted = true;
    scrollToSlide(example.selectedIndex, false, true);
    const heading = slides[current].querySelector('h3');
    if (heading.getBoundingClientRect().bottom > document.documentElement.clientHeight) {
      heading.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  });
  buttons.forEach(button => button.addEventListener('click', () => {
    interacted = true;
    scrollToSlide(current + Number(button.dataset.step), true);
  }));
  for (const event of ['pointerdown', 'wheel', 'focusin']) {
    track.addEventListener(event, () => { interacted = true; }, { passive: true });
  }
  track.addEventListener('scroll', () => {
    clearTimeout(scheduled);
    scheduled = setTimeout(readScroll, 120);
  }, { passive: true });
  track.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target !== track) return;
    const indices = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: slides.length - 1 };
    if (!Object.hasOwn(indices, event.key)) return;
    event.preventDefault();
    scrollToSlide(indices[event.key], true);
  });
  const initial = slides.findIndex(slide => '#' + slide.id === location.hash);
  scrollToSlide(Math.max(0, initial), false);
})();
