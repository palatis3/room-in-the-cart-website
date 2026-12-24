// Use normal image links when a browser doesn't support modal dialogs.
const dialog = document.querySelector('#screen-dialog');
if (dialog && typeof dialog.showModal === 'function') {
  const links = [...document.querySelectorAll('a[data-zoom]')];
  const image = dialog.querySelector('img');
  const viewport = dialog.querySelector('#screen-viewport');
  const note = dialog.querySelector('#screen-note');
  const fullSize = dialog.querySelector('[data-toggle-zoom]');
  let activeEntry;
  let opener;
  let closing = false;

  function setFullSize(enabled) {
    dialog.toggleAttribute('data-full-size', enabled);
    fullSize.setAttribute('aria-pressed', String(enabled));
    if (enabled) {
      viewport.tabIndex = 0;
      viewport.focus({preventScroll:true});
    } else {
      viewport.removeAttribute('tabindex');
    }
    viewport.scrollTo(0, 0);
  }

  function syncViewer() {
    closing = false;
    const entry = history.state?.screenViewer;
    const link = entry && (links[entry.index]?.href === entry.href ? links[entry.index] : links.find(item => item.href === entry.href));
    if (link) {
      activeEntry = entry;
      opener = link;
      if (image.src !== link.href) image.src = link.href;
      const thumbnail = link.querySelector('img') || Array.from(document.images).find(item => item.src === link.href);
      image.alt = link.dataset.zoomAlt || thumbnail?.alt || link.getAttribute('aria-label') || link.textContent.trim();
      note.textContent = link.dataset.zoomNote || '';
      note.hidden = !note.textContent;
      if (!dialog.open) dialog.showModal();
      setFullSize(entry.full === true);
    } else if (activeEntry) {
      if (dialog.open) dialog.close();
      setFullSize(false);
      const previousOpener = opener;
      const {x, y} = activeEntry;
      activeEntry = opener = null;
      // Fragment traversal can restore its own focus and scroll after popstate.
      // If the shopper has already focused a different control, leave it in place.
      const focusAtClose = document.activeElement;
      requestAnimationFrame(() => {
        if (dialog.open || !previousOpener.isConnected) return;
        const current = document.activeElement;
        // Chromium can place focus on the URL fragment itself (for example
        // the Features heading). That is browser restoration, not a new choice.
        if (current !== focusAtClose && current !== document.body && current !== previousOpener &&
            !current?.matches(':target')) return;
        previousOpener.focus({preventScroll:true});
        window.scrollTo({left:x, top:y, behavior:'instant'});
      });
    }
  }

  for (const [index, link] of links.entries()) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const entry = {index, href:link.href, x:window.scrollX, y:window.scrollY, full:false};
      try {
        history.pushState({...history.state, screenViewer:entry}, '');
      } catch {
        return; // The image link still works when history updates are unavailable.
      }
      event.preventDefault();
      syncViewer();
    });
  }
  fullSize.addEventListener('click', () => {
    const enabled = !dialog.hasAttribute('data-full-size');
    history.replaceState({...history.state, screenViewer:{...activeEntry, full:enabled}}, '');
    setFullSize(enabled);
  });
  function closeViewer() {
    if (closing || !activeEntry) return;
    closing = true;
    history.back();
  }
  dialog.querySelector('[data-close-zoom]').addEventListener('click', closeViewer);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeViewer();
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeViewer();
  });
  window.addEventListener('popstate', syncViewer);
  window.addEventListener('pageshow', syncViewer);
  if (history.state?.screenViewer) syncViewer();
}

const headerMenu = document.querySelector('.site-menu');
const headerDrawers = [...document.querySelectorAll('.site-header details')];
if (headerMenu) {
  function closeDrawersOutside(target) {
    for (const drawer of headerDrawers) {
      if (!drawer.contains(target)) drawer.open = false;
    }
  }
  document.addEventListener('focusin', ({target}) => {
    const leavingTools = target.matches('.site-menu nav > a:focus-visible') &&
      headerMenu.querySelector('.nav-tools[open]');
    closeDrawersOutside(target);
    // Tab scrolls before the tool links collapse. On short screens that
    // collapse can pull the next focused link entirely above the viewport.
    if (leavingTools) target.scrollIntoView({block:'nearest', behavior:'instant'});
  });
  document.addEventListener('click', event => {
    closeDrawersOutside(event.target.closest('a') ? null : event.target);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    // Close the nearest open disclosure first so a second Escape can leave the menu.
    const drawer = document.activeElement.closest('.site-header details[open]');
    if (drawer) {
      drawer.open = false;
      drawer.querySelector(':scope > summary').focus();
    }
  });
  headerMenu.addEventListener('toggle', () => {
    if (!headerMenu.open) headerMenu.querySelector('.nav-tools').open = false;
  });
  matchMedia('(max-width: 71.99rem)').addEventListener('change', () => closeDrawersOutside(null));
  window.addEventListener('pageshow', event => {
    // A first visit can finish loading after the shopper has already opened the menu.
    if (event.persisted) closeDrawersOutside(null);
  });
  headerMenu.dataset.menuReady = '';
}

// Opening one budget scenario closes another. Let the layout settle to its
// new height before the browser places the link target under the header.
for (const link of document.querySelectorAll('.period-jumps a[href^="#"]')) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const choice = document.getElementById(link.hash.slice(1));
    if (choice?.matches('details[name="budget-outcome"]')) choice.open = true;
  });
}

const languageLink = document.querySelector('.switch-lang');
if (languageLink) {
  const translatedPage = new URL(languageLink.href);
  const repeatRecipe = document.querySelector('[data-repeat-recipe] input');
  // Keep the finder’s starting point without copying ingredient data.
  const from = new URL(location.href).searchParams.get('from');
  if (document.getElementById('ingredient-dinners') && (from === 'tools' || from === 'pantry')) {
    translatedPage.searchParams.set('from', from);
  }
  let recentDetail;
  function openLinkedDetail() {
    // A new Plans or budget jump supersedes the last answer the reader opened.
    if (document.querySelector('.plan-page, #budget-choices')) recentDetail = undefined;
    const detail = document.getElementById(location.hash.slice(1));
    if (detail?.matches('details[data-language-detail]')) detail.open = true;
  }
  openLinkedDetail();
  window.addEventListener('hashchange', openLinkedDetail);
  for (const detail of document.querySelectorAll('details[data-language-detail]')) {
    // The browser may deliver a parser-queued toggle for an initially open
    // example after this script runs. That is not a new section choice.
    let wasOpen = detail.open;
    detail.addEventListener('toggle', () => {
      if (wasOpen === detail.open) return;
      wasOpen = detail.open;
      if (detail.open) recentDetail = detail;
      else if (recentDetail === detail) recentDetail = undefined;
      syncLanguageSection();
    });
  }
  function syncLanguageSection() {
    const section = document.getElementById(location.hash.slice(1));
    const sectionHash = section?.closest('main')
      ? section.closest('[data-language-anchor]')?.dataset.languageAnchor || location.hash : '';
    translatedPage.hash = recentDetail?.open ? recentDetail.id : sectionHash;
    if (repeatRecipe?.checked) translatedPage.searchParams.set('repeat', '1');
    else if (repeatRecipe) translatedPage.searchParams.delete('repeat');
    languageLink.href = translatedPage.href;
  }
  syncLanguageSection();
  repeatRecipe?.addEventListener('change', syncLanguageSection);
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
  pickupList.textContent = pickupList.dataset.label + '\u00a0→';
}

const footerPear = document.querySelector('.footer-pear');
if (footerPear && 'IntersectionObserver' in window) {
  const arrival = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    arrival.disconnect();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    footerPear.dataset.wave = '';
    footerPear.addEventListener('animationend', () => delete footerPear.dataset.wave, { once: true });
  });
  arrival.observe(footerPear);
}

const siteHeader = document.querySelector('.site-header');
const root = document.documentElement;
const backToTop = document.querySelector('.floating-top');
const brandLink = siteHeader.querySelector('.brand');
const homeHero = document.querySelector('.hp-hero');

// Reserve a stable, separate touch target in the phone header. Keep the
// floating left gutter on wide screens and when the header scrolls away.
function placeReturnPear() {
  const links = [...document.querySelectorAll('.floating-top')];
  const root = document.documentElement;
  let timer;
  const header = document.querySelector('.site-header');
  function fitHeader() {
    const dock = root.hasAttribute('data-sticky-header') && root.hasAttribute('data-return-strip');
    for (const link of links) {
      const row = header.querySelector(link.lang ? '.header-row[lang="'+link.lang+'"]' : '.header-row');
      const brand = dock && row?.querySelector('.brand')?.getBoundingClientRect();
      const list = dock && row?.querySelector('.list-shortcut')?.getBoundingClientRect();
      let slot;
      if (brand?.width && list?.width) {
        if (list.left - brand.right >= 46 && Math.abs(brand.top - list.top) < 2 &&
            Math.min(brand.height, list.height) >= 44) {
          slot = {left:(brand.right + list.left - 44) / 2, top:brand.top};
        } else {
          // Large type can push the language and menu onto a second line.
          // Use the free end of that line before floating over an input.
          const menu = row.querySelector('.site-menu > summary')?.getBoundingClientRect();
          const right = row.getBoundingClientRect().right;
          if (menu?.width && menu.height >= 44 && menu.top >= Math.max(brand.bottom, list.bottom) &&
              right - menu.right >= 48) {
            slot = {left:right - 44, top:menu.top};
          }
        }
      }
      link.toggleAttribute('data-pear-slot', Boolean(slot));
      if (slot) {
        link.style.setProperty('--pear-x', Math.floor(slot.left) + 'px');
        link.style.setProperty('--pear-y', Math.round(slot.top - header.getBoundingClientRect().top) + 'px');
        link.style.removeProperty('--pear-lift');
      }
    }
  }
  function position() {
    const pear = links.find(link => !link.hidden && link.getClientRects().length);
    if (!pear || pear.hasAttribute('data-pear-slot') || pear.matches(':active, :focus-visible')) return;
    if (!root.hasAttribute('data-return-strip') || !window.scrollY) {
      pear.style.removeProperty('--pear-lift');
      return;
    }
    const box = pear.getBoundingClientRect();
    const base = box.bottom + (parseFloat(pear.style.getPropertyValue('--pear-lift')) || 0);
    const floor = Math.min(120, root.clientHeight / 4);
    const controls = [];
    for (const item of document.querySelectorAll('main :is(a[href],input,select,button,textarea,summary),footer a')) {
      const r = item.getBoundingClientRect();
      if (!r.width || !r.height || r.right <= box.left || r.left >= box.right + 3) continue;
      if (r.top < base && r.bottom > base - box.height - floor) controls.push(r);
    }
    // Read rectangles once. Do not chase every frame of a swipe.
    let bottom = base;
    for (const r of controls.sort((a,b) => b.bottom - a.bottom)) {
      if (r.top < bottom && r.bottom > bottom - box.height) bottom = r.top - 4;
    }
    const rise = Math.ceil(base - bottom);
    if (rise > 0 && rise <= floor) pear.style.setProperty('--pear-lift', rise + 'px');
    else pear.style.removeProperty('--pear-lift');
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(position, 85);
  }
  const fit = new ResizeObserver(fitHeader);
  for (const el of header.querySelectorAll('.header-row, .brand, .list-shortcut, .switch-lang, .site-menu > summary')) fit.observe(el);
  new MutationObserver(fitHeader).observe(root, { attributeFilter: ['data-sticky-header','data-return-strip'] });
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  new ResizeObserver(schedule).observe(document.querySelector('main'));
  document.addEventListener('focusout', schedule);
}
placeReturnPear();

const returnArt = backToTop.querySelector('template');
function updateTopLink() {
  // The opening hero keeps its full width. Show the control once that artwork
  // has cleared the lower-left corner and the reader has moved down the page.
  // Focusing the sticky brand can move the viewport across the threshold
  // after Shift+Tab. Never remove the focused link before Enter reaches it.
  if (!backToTop.hidden && window.scrollY > 0 &&
      (document.activeElement === backToTop || document.activeElement === brandLink)) return;
  // Leave a native arrow in the link if scripts or the illustration fail.
  // Start the small image on first scroll, before the link appears.
  if (window.scrollY > 0 && returnArt?.isConnected) {
    const img = returnArt.content.querySelector('img');
    img.addEventListener('load', () => img.classList.add('ready'), {once:true});
    returnArt.replaceWith(img);
  }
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
for (const link of [brandLink, backToTop]) {
  link.addEventListener('blur', () => requestAnimationFrame(updateTopLink));
}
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
const directoryPath = siteHeader.querySelector('a[href$="#iphone-features"]')?.pathname;
const referrer = document.referrer && new URL(document.referrer);
const fromDirectory = referrer?.origin === location.origin &&
  referrer.pathname === directoryPath && directoryPath !== location.pathname;
function landingElement() {
  if (landingHash) return document.getElementById(landingHash.slice(1));
  return fromDirectory ? document.querySelector('main h1') : null;
}
const landingTarget = landingElement();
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
        const target = landingElement();
        if (target && (fromDirectory || target.matches('.fl-group, .fl-task'))) {
          const focusable = 'h1, h2, h3, h4, input, select, button, summary, a[href]';
          const heading = target.matches(focusable) ? target :
            document.getElementById(target.getAttribute('aria-labelledby')) || target.querySelector(focusable);
          if (heading?.getClientRects().length) {
            // Focus can reach a field before the first keystroke, while fonts load.
            // Moving it now would send that keystroke to the heading instead.
            const active = document.activeElement;
            if (active === heading || !active?.matches('input, select, textarea, [contenteditable]')) {
              if (heading.tabIndex < 0) heading.tabIndex = -1;
              heading.focus({preventScroll: true});
              // A label or example name just above the first control belongs
              // in the landing view too. Keep focus on the working control.
              const frame = target.matches('#freezer-sheet, #prep-shopping, #weekly-menu, #worksheet, #shop-route, #budget-choices') ? target : heading;
              const align = () => {
                const fits = heading.getBoundingClientRect().bottom - frame.getBoundingClientRect().top <
                  root.clientHeight - siteHeader.offsetHeight - 72;
                (fits ? frame : heading).scrollIntoView({block: 'start', behavior: 'instant'});
              };
              align();
              if (fromDirectory && landingHash) {
                // A late layout change above a guide can move the focused heading
                // after the first paint. Correct it once, unless the reader moved.
                await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                if (!pendingJump.signal.aborted && document.activeElement === heading &&
                    location.hash === landingHash && heading.getClientRects().length) {
                  if (frame.getBoundingClientRect().top < siteHeader.getBoundingClientRect().bottom - 1 ||
                      heading.getBoundingClientRect().top >= root.clientHeight) align();
                }
              }
            }
            pendingJump.abort();
            return;
          }
        }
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
