// Use normal image links when a browser doesn't support modal dialogs.
const dialog = document.querySelector('#screen-dialog');
let trigger;
if (dialog && typeof dialog.showModal === 'function') {
  const image = dialog.querySelector('img');
  const viewport = dialog.querySelector('#screen-viewport');
  const fullSize = dialog.querySelector('[data-toggle-zoom]');
  function setFullSize(enabled) {
    dialog.toggleAttribute('data-full-size', enabled);
    fullSize.setAttribute('aria-pressed', String(enabled));
    if (enabled) {
      viewport.tabIndex = 0;
      viewport.focus();
    } else {
      viewport.removeAttribute('tabindex');
    }
    viewport.scrollTo(0, 0);
  }
  fullSize.addEventListener('click', () => setFullSize(!dialog.hasAttribute('data-full-size')));
  document.querySelectorAll('a[data-zoom]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      image.src = link.href;
      const thumbnail = link.querySelector('img') || Array.from(document.images).find(item => item.src === link.href);
      image.alt = link.dataset.zoomAlt || thumbnail?.alt || link.getAttribute('aria-label') || link.textContent.trim();
      trigger = link;
      dialog.showModal();
    });
  });
  dialog.querySelector('[data-close-zoom]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    setFullSize(false);
    trigger?.focus();
  });
}

for (const menu of document.querySelectorAll('.tool-menu, .site-menu')) {
  menu.addEventListener('focusout', event => {
    // WebKit blurs the summary without focusing a tapped link. Let its click finish.
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open && menu.contains(document.activeElement)) {
      const group = document.activeElement.closest('.nav-group[open]');
      if (group) {
        group.open = false;
        group.querySelector('summary').focus();
        return;
      }
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  menu.dataset.menuReady = '';
}

const languageLink = document.querySelector('.switch-lang');
if (languageLink) {
  const translatedPage = new URL(languageLink.href);
  let recentDetail;
  function openLinkedDetail() {
    const detail = document.getElementById(location.hash.slice(1));
    if (detail?.matches('details[data-language-detail]')) detail.open = true;
  }
  openLinkedDetail();
  window.addEventListener('hashchange', openLinkedDetail);
  for (const detail of document.querySelectorAll('details[data-language-detail]')) {
    detail.addEventListener('toggle', () => {
      if (detail.open) recentDetail = detail;
      else if (recentDetail === detail) recentDetail = undefined;
      syncLanguageSection();
    });
  }
  function syncLanguageSection() {
    const section = document.getElementById(location.hash.slice(1));
    const sectionHash = section?.closest('main') && !section.closest('[data-localized-only]') ? location.hash : '';
    translatedPage.hash = recentDetail?.open ? recentDetail.id : sectionHash;
    languageLink.href = translatedPage.href;
  }
  syncLanguageSection();
  window.addEventListener('hashchange', syncLanguageSection);
  window.addEventListener('pageshow', syncLanguageSection);
  // The estimator and worksheet can update the URL through history.pushState or
  // replaceState, which do not dispatch hashchange.
  languageLink.addEventListener('focus', syncLanguageSection);
  languageLink.addEventListener('pointerdown', syncLanguageSection);
  languageLink.addEventListener('click', syncLanguageSection, true);
}

document.querySelectorAll('[data-print-guide]').forEach(button => {
  button.addEventListener('click', () => window.print());
  button.hidden = false;
});

const pickupList = document.querySelector('[data-pickup-handoff]');
if (pickupList) {
  const destination = new URL(pickupList.href);
  destination.searchParams.set('pickup', 'wraps');
  pickupList.href = destination.href;
  pickupList.textContent = pickupList.dataset.label + ' →';
}
