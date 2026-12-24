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
      example.checked = country === 'mx' && url.searchParams.get('preview') === 'us';
      if (returning && linked && country !== linked) {
        setMarket(url);
        history.replaceState(history.state, '', url);
      }
      break;
    }
  }

  function updateLanguageLink() {
    if (!languageLink) return;
    const target = new URL(languageLink.href);
    if (selected) setMarket(target);
    if (milk?.getAttribute('aria-pressed') === 'true') target.searchParams.set('demo', 'milk');
    else target.searchParams.delete('demo');
    languageLink.href = target.href;
  }

  function setMarket(url) {
    url.searchParams.set('market', selected);
    if (selected === 'mx' && example.checked) url.searchParams.set('preview', 'us');
    else url.searchParams.delete('preview');
  }

  function saveCountry(event) {
    if (!choices.includes(event.target) && event.target !== example) return;
    remember(choices.find(option => option.checked).value);
    const url = new URL(location.href);
    setMarket(url);
    history.replaceState(history.state, '', url);
    updateLanguageLink();
  }

  const traversed = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  restoreCountry(traversed);
  // Click also captures an explicit choice of the initially selected country.
  example.addEventListener('change', event => {
    saveCountry(event);
    if (example.checked) {
      document.getElementById('plan-preview-status').scrollIntoView({block:'nearest', behavior:'instant'});
    }
  });
  chooser.addEventListener('click', saveCountry);
  chooser.addEventListener('change', event => {
    example.checked = false;
    saveCountry(event);
  });
  window.addEventListener('pageshow', event => {
    // Browsers can restore form controls after dispatching pageshow.
    if (event.persisted || traversed) requestAnimationFrame(() => restoreCountry(true));
  });
  const milk = document.querySelector('[data-check-milk]');
  if (milk) {
    const outcome = document.getElementById('milk-outcome');
    const toggle = checked => {
      milk.setAttribute('aria-pressed', String(checked));
      milk.lastChild.textContent = checked ? milk.dataset.on : milk.dataset.off;
      outcome.querySelector('[data-before]').hidden = checked;
      outcome.querySelector('[data-after]').hidden = !checked;
    };
    toggle(new URL(location.href).searchParams.get('demo') === 'milk');
    milk.hidden = false;
    milk.addEventListener('click', () => {
      toggle(milk.getAttribute('aria-pressed') !== 'true');
      updateLanguageLink();
    });
  }
  for (const event of ['focusin', 'pointerdown', 'click', 'contextmenu', 'auxclick']) {
    document.addEventListener(event, e => {
      if (languageLink?.contains(e.target)) updateLanguageLink();
    });
  }
})();
