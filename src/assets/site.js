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

const siteHeader = document.querySelector('.site-header');
const root = document.documentElement;
const backToTop = document.querySelector('.floating-top');
const homeHero = document.querySelector('.hp-hero');
function updateTopLink() {
  // The opening hero keeps its full width. Show the control once that artwork
  // has cleared the lower-left corner and the reader has moved down the page.
  backToTop.hidden = window.scrollY < Math.min(240, root.clientHeight / 2) ||
    (homeHero && homeHero.getBoundingClientRect().bottom > root.clientHeight - 64);
}

function measureHeader() {
  const height = siteHeader.offsetHeight;
  const viewportHeight = window.visualViewport?.height ?? root.clientHeight;
  // Give short screens, enlarged text and the onscreen keyboard room for the page.
  root.toggleAttribute('data-sticky-header', height <= viewportHeight / 4);
  // Preserve a phone's reading column, including when the reader enlarges text.
  const largeText = root.clientWidth < 16 * parseFloat(getComputedStyle(root).fontSize);
  if (largeText || root.clientWidth <= 420) root.setAttribute('data-return-strip', largeText ? 'large-text' : 'phone');
  else root.removeAttribute('data-return-strip');
  root.style.setProperty('--site-header-height', height + 'px');
  updateTopLink();
}

measureHeader();
new ResizeObserver(measureHeader).observe(siteHeader);
window.addEventListener('resize', measureHeader);
window.visualViewport?.addEventListener('resize', measureHeader);
window.addEventListener('scroll', updateTopLink, { passive: true });
window.addEventListener('pageshow', measureHeader);

// Some browsers consider a Tab destination visible while it is behind a sticky header.
document.addEventListener('focusin', ({ target }) => {
  if (!target.matches(':focus-visible') || !target.closest('main, footer')) return;
  const box = target.getBoundingClientRect();
  if (root.hasAttribute('data-sticky-header') && box.top < siteHeader.offsetHeight && box.bottom > 0) {
    target.scrollIntoView({ block: 'start' });
  } else if (root.hasAttribute('data-return-strip') && !backToTop.hidden) {
    const availableBottom = root.clientHeight - parseFloat(getComputedStyle(root).scrollPaddingBottom);
    const availableTop = Math.max(0, siteHeader.getBoundingClientRect().bottom);
    if (box.height <= availableBottom - availableTop && box.top < root.clientHeight && box.bottom > availableBottom) {
      target.scrollIntoView({ block: 'end' });
    }
  }
});

// Opening a disclosure, loading fonts or rendering the home panels can move
// a fragment after the browser has scrolled. Respect history and user input.
const landingHash = location.hash;
const landingTarget = document.getElementById(landingHash.slice(1));
const disclosure = landingTarget?.closest('main details');
const homeIntro = {
  '#taco-night': '.hp-demo-intro',
  '#guides': '#hp-guides-title',
  '#app-highlights': '#hf-title',
}[landingHash];
if (landingTarget?.closest('main') && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  if (disclosure) disclosure.open = true;
  const pendingJump = new AbortController();
  for (const event of ['pointerdown', 'wheel', 'keydown', 'touchstart', 'hashchange', 'pagehide']) {
    window.addEventListener(event, () => pendingJump.abort(), { passive: true, signal: pendingJump.signal });
  }
  window.addEventListener('pageshow', async event => {
    if (!event.persisted) {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (!pendingJump.signal.aborted && location.hash === landingHash) {
        // Tool startup may have replaced the original field or result.
        const target = document.getElementById(landingHash.slice(1));
        const intro = homeIntro ? target?.querySelector(homeIntro) : target;
        if (intro?.getClientRects().length) {
          const box = intro.getBoundingClientRect();
          const headerBottom = Math.max(0, siteHeader.getBoundingClientRect().bottom);
          const aboveView = homeIntro ? box.top < headerBottom : box.bottom <= headerBottom;
          if (aboveView || box.top >= document.documentElement.clientHeight) {
            target.scrollIntoView({ block: 'start', behavior: 'instant' });
          }
        }
      }
    }
    pendingJump.abort();
  }, { once: true, signal: pendingJump.signal });
}
