// Keep an explicit App Store choice when the reader switches pages or languages.
(() => {
  const chooser = document.querySelector('.plan-market');
  if (!chooser) return;
  const choices = [...chooser.querySelectorAll('input')];
  const example = document.querySelector('.plan-show-example input');
  const languageLink = document.querySelector('.switch-lang');
  const key = 'ritc-plan-country';
  let selected;

  function remember(country) {
    selected = country;
    try { localStorage.setItem(key, country); } catch {}
  }

  function restoreCountry(returning = false) {
    let saved;
    // Older visits saved the same preference in session storage.
    try { saved = localStorage.getItem(key) || sessionStorage.getItem(key); } catch {}
    const url = new URL(location.href);
    const linked = url.searchParams.get('market');
    const candidates = returning ? [saved, linked] : [linked, saved];
    for (const country of candidates) {
      const choice = choices.find(option => option.value === country);
      if (!choice) continue;
      choice.checked = true;
      remember(country);
      if (returning && linked && country !== linked) {
        url.searchParams.set('market', country);
        history.replaceState(history.state, '', url);
      }
      break;
    }
  }

  function updateLanguageLink() {
    if (!languageLink || !selected) return;
    const target = new URL(languageLink.href);
    target.searchParams.set('market', selected);
    languageLink.href = target.href;
  }

  function saveCountry(event) {
    if (!choices.includes(event.target)) return;
    remember(event.target.value);
    const url = new URL(location.href);
    url.searchParams.set('market', selected);
    history.replaceState(history.state, '', url);
    updateLanguageLink();
  }

  const traversed = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  restoreCountry(traversed);
  // Click also captures an explicit choice of the initially selected country.
  chooser.addEventListener('click', saveCountry);
  chooser.addEventListener('change', event => {
    example.checked = false;
    saveCountry(event);
  });
  window.addEventListener('pageshow', event => {
    // Browsers can restore form controls after dispatching pageshow.
    if (event.persisted || traversed) requestAnimationFrame(() => restoreCountry(true));
  });
  for (const event of ['focusin', 'pointerdown', 'click', 'contextmenu', 'auxclick']) {
    document.addEventListener(event, e => {
      if (languageLink?.contains(e.target)) updateLanguageLink();
    });
  }
})();
