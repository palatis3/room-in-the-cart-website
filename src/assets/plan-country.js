// Carry the reader’s App Store choice between plan pages and translations.
(() => {
  const chooser = document.querySelector('.plan-market');
  if (!chooser) return;
  const choices = [...chooser.querySelectorAll('input')];
  const languageLink = document.querySelector('.switch-lang');
  const key = 'ritc-plan-country';

  function restoreCountry() {
    let selected = new URL(location.href).searchParams.get('market');
    if (!choices.some(choice => choice.value === selected)) {
      try { selected = sessionStorage.getItem(key); } catch {}
    }
    const choice = choices.find(option => option.value === selected);
    if (choice) {
      choice.checked = true;
      try { sessionStorage.setItem(key, selected); } catch {}
    }
  }

  function updateLanguageLink() {
    if (!languageLink) return;
    const target = new URL(languageLink.href);
    target.searchParams.set('market', chooser.querySelector(':checked').value);
    languageLink.href = target.href;
  }

  function saveCountry() {
    const selected = chooser.querySelector(':checked').value;
    try { sessionStorage.setItem(key, selected); } catch {}
    const url = new URL(location.href);
    url.searchParams.set('market', selected);
    history.replaceState(history.state, '', url);
    updateLanguageLink();
  }

  restoreCountry();
  chooser.addEventListener('change', saveCountry);
  window.addEventListener('pageshow', restoreCountry);
  for (const event of ['focusin', 'pointerdown', 'click', 'contextmenu', 'auxclick']) {
    document.addEventListener(event, e => {
      if (languageLink?.contains(e.target)) updateLanguageLink();
    });
  }
})();
