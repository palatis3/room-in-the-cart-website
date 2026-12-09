// Only the public example's two choices cross languages. The list page
// accepts the resulting quantity and manages its own local edit history.
const demo = document.querySelector('[data-dinner-demo]');
if (demo) {
  const diners = demo.querySelector('.hp-choices');
  const lunch = demo.querySelector('[name=reserve-lunch]');
  const list = demo.querySelector('[data-list-link]');
  const skip = document.querySelector('[data-skip-result]');
  const language = document.querySelector('.switch-lang');
  const incoming = new URLSearchParams(location.search);
  if (incoming.get('diners') === '5') diners.querySelector('[value="5"]').checked = true;
  if (incoming.get('lunch') === '0') lunch.checked = false;

  function pairLanguage() {
    if (!language) return;
    const next = new URL(language.href);
    if (diners.querySelector(':checked').value === '5') next.searchParams.set('diners', '5');
    else next.searchParams.delete('diners');
    if (lunch.checked) next.searchParams.delete('lunch');
    else next.searchParams.set('lunch', '0');
    language.href = next.href;
  }

  function updateDinner() {
    const demand = Number(diners.querySelector(':checked').value) * 2;
    const available = lunch.checked ? 6 : 8;
    const gap = Math.max(0, demand - available);
    demo.querySelector('[data-demand]').textContent = demand;
    demo.querySelector('[data-available]').textContent = available;
    demo.querySelector('[data-missing]').textContent = gap;
    demo.querySelector('.hp-cart').dataset.pieces = String(gap);
    demo.querySelector('[data-shortfall]').hidden = !gap;
    demo.querySelector('[data-enough]').hidden = gap > 0;
    list.search = gap ? '?tortillas=' + gap : '';
    list.querySelector('[data-link-text]').textContent = gap
      ? list.dataset.add.replace('{n}', gap) : list.dataset.open;
    skip.textContent = gap ? skip.dataset.gap.replace('{n}', gap) : skip.dataset.covered;
    document.querySelector('[data-keep-lunch]').hidden = !lunch.checked;
    pairLanguage();
  }

  diners.disabled = false;
  lunch.disabled = false;
  demo.querySelector('[data-demo-fallback]').hidden = true;
  demo.addEventListener('change', updateDinner);
  // The common switcher resolves the translated section before we add choices.
  for (const event of ['focusin', 'pointerdown', 'click', 'contextmenu']) {
    document.addEventListener(event, e => {
      if (language?.contains(e.target)) pairLanguage();
    });
  }
  window.addEventListener('hashchange', () => queueMicrotask(pairLanguage));
  window.addEventListener('pageshow', () => queueMicrotask(updateDinner));
  updateDinner();
}

// Keep the lower illustrations out of the initial mobile request queue.
// The recipe and the numbered slide position are always present in text.
const art = document.querySelectorAll('[data-kitchen-art]');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.dataset.painted = '';
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -64px' });
  for (const piece of art) observer.observe(piece);
} else {
  for (const piece of art) piece.dataset.painted = '';
}
