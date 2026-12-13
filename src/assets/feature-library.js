import {catalogTerms, searchIntent} from './feature-library-search.js';

(() => {
  const page = document.querySelector(".fl-page");
  if (!page) return;
  // One example at a time. The first remains a normal link without JS.
  const steps = page.querySelector('.fl-steps');
  const samples = [...page.querySelectorAll('[data-sample]')];
  const stage = page.querySelector('.fl-samples');
  let shown = 0;
  let requested = 0;
  let revision = 0;

  // A hidden lazy image can have a source but still have no pixels in WebKit.
  // Load only the chosen scene. Keep the current one usable until both images settle.
  async function prepareImage(image) {
    image.loading = "eager";
    if (!image.complete) {
      await new Promise(resolve => {
        function settle() {
          image.removeEventListener("load", settle);
          image.removeEventListener("error", settle);
          resolve();
        }
        image.addEventListener("load", settle);
        image.addEventListener("error", settle);
      });
    }
    // Decode after load. A resize may select another responsive source meanwhile.
    if (image.naturalWidth) {
      try { await image.decode(); }
      catch { /* Selecting another responsive source aborts the previous decode. */ }
    }
  }

  // History and language restores must activate the correct guide immediately.
  // Keep its localized description visible while the preview loads or if it fails.
  function reflectImage(sample) {
    const ready = sample.querySelector('.fl-phone img').naturalWidth > 0;
    sample.querySelector('.fl-art').hidden = !ready;
    sample.querySelector('.fl-image-description').hidden = ready;
  }
  for (const sample of samples) {
    const picture = sample.querySelector('.fl-phone img');
    const fallback = document.createElement('p');
    fallback.className = 'fl-image-description';
    fallback.textContent = picture.alt;
    fallback.hidden = true;
    sample.querySelector('.fl-art').after(fallback);
    picture.addEventListener('error', () => reflectImage(sample));
    picture.addEventListener('load', () => reflectImage(sample));
    if (picture.complete) reflectImage(sample);
  }

  function showSample(index) {
    revision++;
    requested = Number.isInteger(index) && samples[index] ? index : 0;
    stage.removeAttribute("aria-busy");
    const sample = samples[requested];
    // A lazy thumbnail inside a hidden scene cannot start loading on its own.
    const phone = sample.querySelector('.fl-phone img');
    if (!phone.naturalWidth) phone.loading = "eager";
    reflectImage(sample);
    if (requested === shown) return;
    samples[shown].hidden = true;
    shown = requested;
    samples[shown].hidden = false;
    steps.querySelector('b').textContent = String(shown + 1);
  }
  steps.addEventListener('click', async event => {
    const button = event.target.closest('[data-step]');
    if (!button) return;
    const next = (requested + Number(button.dataset.step) + samples.length) % samples.length;
    const ticket = ++revision;
    requested = next;
    if (next !== shown) {
      stage.setAttribute("aria-busy", "true");
      await Promise.all([...samples[next].querySelectorAll("img")].map(prepareImage));
      // Back, another tap, or the language switch can supersede this request.
      if (revision !== ticket) return;
    }
    showSample(next);
    remember();
  });
  window.addEventListener("pagehide", () => showSample(shown));
  steps.hidden = false;

  const form = page.querySelector(".fl-search");
  const input = form.querySelector("input");
  const clearButton = form.querySelector("[data-clear]");
  const noResultsLinks = form.querySelector("[data-no-results-links]");
  const count = form.querySelector("[role=status]");
  const matchesLink = form.querySelector("[data-matches]");
  const iphoneMatch = form.querySelector("[data-iphone-match]");
  const iphoneTitle = iphoneMatch.firstElementChild.textContent;
  const webMatch = form.querySelector("[data-web-match]");
  const planAnswer = form.querySelector("[data-plan-answer]");
  const scopeButton = form.querySelector("[data-search-scope]");
  const topicNav = page.querySelector(".fl-topic-nav");
  const topicLinks = [...topicNav.querySelectorAll("[data-topic-filter]")];
  const directory = page.querySelector(".fl-directory");
  const groups = [...page.querySelectorAll(".fl-group")];
  const other = page.querySelector(".fl-other");
  const languageLink = document.querySelector(".switch-lang");
  const transferKey = "roominthecart:feature-search:switch";
  const returnKey = "roominthecart:feature-directory:return";
  const aliases = new Map();
  for (const forms of [
    ["receipt", "receipts", "ticket", "tickets", "recibo", "recibos"],
    ["pantry", "pantries", "despensa", "despensas", "alacena", "alacenas"],
  ]) {
    for (const word of forms) aliases.set(word, forms);
  }
  function indexWords(text) {
    return [...new Set(text.split(" ").flatMap(word => aliases.get(word) || [word]))];
  }
  const features = groups.flatMap(group => [...group.querySelectorAll(".fl-feature")].map(detail => ({
    group, detail, link: detail.querySelector("summary"),
    words: indexWords(detail.dataset.index), keywords: indexWords(detail.dataset.keywords),
  })));
  const tasks = [...directory.querySelectorAll("li")].map(row => ({
    row, link: row.querySelector("a"), href: row.querySelector("a").getAttribute("href"),
    title: row.querySelector("a span").textContent, words: indexWords(row.dataset.index),
  }));
  let topic = "";
  let scoped = false;
  let beforeSearch;
  let firstResult;
  let dinnerFoods;

  // Keep private queries out of URLs and request logs. Normal history traversal
  // restores its own entry. A deliberate language or guide link gets a one-use
  // handoff even if the browser discarded the previous document.
  function currentState() {
    return {query: input.value, topic, scoped, sample: shown};
  }
  function remember() {
    const state = currentState();
    const previous = history.state?.featureDirectory;
    if (previous?.query === state.query && previous.topic === state.topic && previous.scoped === scoped && previous.sample === shown) return;
    try { history.replaceState({...history.state, featureDirectory: state}, ""); }
    catch { /* The current page still filters when history storage is unavailable. */ }
  }
  function readTransfer(key) {
    try { return JSON.parse(sessionStorage.getItem(key)); }
    catch { return null; }
  }
  function consumeTransfer(key) {
    try { sessionStorage.removeItem(key); } catch { /* Session storage may be blocked. */ }
  }
  function restore() {
    const address = new URL(location.href);
    let state = history.state?.featureDirectory;
    if (address.searchParams.get("continue") === "search") {
      const transfer = readTransfer(transferKey);
      if (transfer?.destination === location.pathname) {
        state = transfer;
        consumeTransfer(transferKey);
      }
      address.searchParams.delete("continue");
      try { history.replaceState(history.state, "", address); } catch { /* URL cleanup is optional. */ }
    } else if (!state && document.referrer) {
      // A named chapter from a guide must open even when the former search
      // hides it. Only an unqualified return should restore that search.
      const transfer = readTransfer(returnKey);
      const from = new URL(document.referrer);
      if (transfer?.directory === location.pathname && from.origin === location.origin && from.pathname === transfer.guide) {
        if (!address.hash) state = transfer;
        consumeTransfer(returnKey);
      }
    }
    showSample(state?.sample);
    input.value = state?.query ?? history.state?.featureSearch ?? "";
    topic = groups.some(group => group.id === state?.topic) ? state.topic : "";
    scoped = Boolean(topic && state?.scoped);
    remember();
  }

  function filter() {
    const terms = catalogTerms(input.value);
    const intent = searchIntent(input.value, document.documentElement.lang);
    const candidates = new Map();
    const searching = terms.length > 0;
    const activeTopic = searching && !scoped ? "" : topic;
    const contains = words => terms.every(term => words.some(word => word.startsWith(term)));
    let matches = 0;
    let firstKeyword;
    let firstFeature;
    let firstTask;
    if (searching && !beforeSearch) beforeSearch = new Set(page.querySelectorAll(".fl-feature[open]"));

    for (const {group, detail, link, words, keywords} of features) {
      const matched = (!activeTopic || activeTopic === group.id) && ((!intent.specific && contains(words)) || intent.ids.includes(detail.id));
      detail.hidden = !matched;
      if (searching) detail.open = matched;
      else if (beforeSearch) detail.open = beforeSearch.has(detail);
      if (matched) {
        matches++;
        candidates.set(detail.id, link);
        firstFeature ??= link;
        if (searching && contains(keywords)) firstKeyword ??= link;
      }
    }
    if (!searching) beforeSearch = undefined;
    const phoneMatches = matches;
    for (const section of groups) section.hidden = !section.querySelector(".fl-feature:not([hidden])");
    for (const {row, link, words, title, href} of tasks) {
      const selected = intent.action && intent.action === row.dataset.action;
      link.href = selected || (intent.webId === link.id && row.dataset.actionUrl) ? row.dataset.actionUrl : href;
      if (selected && (intent.recipe || intent.fragment)) link.hash = intent.recipe || intent.fragment;
      link.firstElementChild.textContent = selected ? (intent.title || row.dataset.actionTitle) : title;
      if (intent.action === "listHelp" && row.dataset.browserHelp) {
        link.href = intent.phoneFirst ? row.dataset.recordHelp : row.dataset.browserHelp;
        link.firstElementChild.textContent = intent.phoneFirst ? iphoneMatch.dataset.recordTitle : row.dataset.browserTitle;
      }
      row.hidden = Boolean(activeTopic) || !((!intent.specific && contains(words)) || intent.ids.includes(link.id));
      if (!row.hidden) {
        matches++;
        candidates.set(link.id, link);
        firstTask ??= link;
      }
    }
    for (const section of directory.querySelectorAll(".fl-task, .fl-kind")) {
      section.hidden = !section.querySelector("li:not([hidden])");
    }
    for (const link of topicLinks) {
      if (link.dataset.topicFilter === topic) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    scopeButton.hidden = !topic;
    scopeButton.setAttribute("aria-pressed", String(scoped));
    if (topic) {
      const name = topicLinks.find(link => link.dataset.topicFilter === topic).querySelector("strong").textContent;
      scopeButton.textContent = scoped ? name + " ×" : scopeButton.dataset.only + " · " + name;
      scopeButton.setAttribute("aria-label", (scoped ? scopeButton.dataset.remove : scopeButton.dataset.only) + " · " + name);
    }
    clearButton.disabled = !input.value && !topic;
    page.classList.toggle("fl-filtered", searching);
    page.classList.toggle("fl-topic-selected", Boolean(topic));
    topicNav.hidden = searching && matches > 0;
    firstResult = intent.ids.map(id => candidates.get(id)).find(Boolean) || firstKeyword || firstFeature || firstTask;
    const listHelp = intent.action === "listHelp" && firstResult?.id === "task-list";
    const direct = listHelp || (intent.action && firstResult?.closest("li")?.dataset.action === intent.action);
    // A single direct answer is already linked beside the query. Don't
    // present the identical link as a second search result further down.
    other.hidden = !firstTask || (direct && matches === 1) || listHelp;
    planAnswer.hidden = !(direct && intent.action === "plans");
    const nativeMatch = direct && candidates.get(intent.nativeId);
    iphoneMatch.hidden = !nativeMatch;
    if (nativeMatch) {
      const paired = listHelp && firstResult.closest("li").dataset;
      const browserFirst = listHelp && !intent.phoneFirst;
      iphoneMatch.firstElementChild.textContent = !listHelp ? iphoneTitle
        : browserFirst ? iphoneMatch.dataset.recordTitle : paired.browserTitle;
      iphoneMatch.lastElementChild.textContent = listHelp ? "→" : "↓";
      iphoneMatch.href = !listHelp ? "#" + nativeMatch.id
        : browserFirst ? paired.recordHelp : paired.browserHelp;
    }
    const webAlternative = !direct && candidates.get(intent.webId);
    webMatch.hidden = !webAlternative;
    if (webAlternative) webMatch.href = webAlternative.closest("li").dataset.actionUrl || webAlternative.getAttribute("href");
    dinnerFoods = direct && intent.action === "dinner" ? intent.foods : null;
    matchesLink.hidden = !searching || !firstResult;
    if (!matchesLink.hidden) {
      matchesLink.href = direct ? firstResult.href : "#" + firstResult.id;
      matchesLink.lastElementChild.textContent = direct ? "→" : "↓";
      matchesLink.querySelector("[data-result-title]").textContent =
        (candidates.get(intent.ids[0]) === firstResult && intent.title) || firstResult.firstElementChild.textContent;
    }
    const message = !searching && !topic ? count.dataset.all
      : !matches ? count.dataset.none : matches === 1 ? count.dataset.one : count.dataset.some;
    noResultsLinks.hidden = !searching || matches > 0;
    let summary = message.replace("{n}", matches).replace("{total}", features.length).replace("{tasks}", tasks.length);
    // The quick links lead into the directory. They aren't additional matches.
    if (searching && phoneMatches && matches > phoneMatches) {
      const links = matches - phoneMatches;
      const es = document.documentElement.lang.startsWith("es");
      const kind = es ? (links === 1 ? "enlace web" : "enlaces web") : (links === 1 ? "web link" : "web links");
      summary += " · " + phoneMatches + (es ? " en iPhone" : " on iPhone") + " · " + links + " " + kind;
    }
    count.textContent = summary;
  }

  function reset() {
    input.value = "";
    topic = "";
    scoped = false;
    filter();
    remember();
  }
  function isOrdinaryClick(event) {
    return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    // The direct action is already beside the question. Focusing its duplicate
    // in the full directory can skip a whole page of useful results.
    if (!matchesLink.hidden) {
      const target = matchesLink.href === firstResult.href ? matchesLink : firstResult;
      target.focus({preventScroll:true});
      // When there is room, keep the question, the price or other guidance
      // and all the immediate choices together after pressing Return.
      const root = document.documentElement;
      const style = getComputedStyle(root);
      const room = root.clientHeight - (parseFloat(style.scrollPaddingTop) || 0)
        - (parseFloat(style.scrollPaddingBottom) || 0);
      const area = target === matchesLink && form.offsetHeight <= room ? form : target;
      area.scrollIntoView({block:area === form ? "start" : "nearest", behavior:"instant"});
    }
    else if (!input.value.trim()) {
      focusDestination(document.getElementById("fl-featured-title"));
    } else input.focus();
  });
  input.addEventListener("input", () => {
    filter();
    remember();
  });
  scopeButton.addEventListener("click", () => {
    scoped = !scoped;
    filter();
    remember();
    input.focus();
  });
  clearButton.addEventListener("click", () => {
    reset();
    input.focus();
  });
  function scrollToHeading(heading) {
    if (!heading) return;
    const back = heading.closest(".fl-group-intro")?.querySelector(".fl-chapter-top");
    let start = heading;
    if (back) {
      const padding = getComputedStyle(document.documentElement);
      const available = document.documentElement.clientHeight - (parseFloat(padding.scrollPaddingTop) || 0)
        - (parseFloat(padding.scrollPaddingBottom) || 0) - (parseFloat(getComputedStyle(back).scrollMarginTop) || 0);
      if (heading.getBoundingClientRect().bottom - back.getBoundingClientRect().top <= available) start = back;
    }
    start.scrollIntoView({block: "start", behavior: "instant"});
  }
  function focusDestination(target) {
    const heading = target?.matches(".fl-group, .fl-task") ? target.querySelector("h2") : target;
    heading?.focus({preventScroll: true});
    scrollToHeading(heading === input ? input.labels[0] : heading);
  }
  // Keep the heading in view when the reader enlarges text after arriving.
  // Once they start reading elsewhere, their scroll position takes priority.
  const anchors = "#iphone-features, #fl-featured-title, #web-tools, #fl-other-title, .fl-group h2, .fl-task h2";
  const reflow = new ResizeObserver(([entry]) => {
    if (entry.target === document.activeElement) scrollToHeading(entry.target);
  });
  document.addEventListener("focusin", ({target}) => {
    reflow.disconnect();
    if (target.matches(anchors)) reflow.observe(target);
  });
  for (const event of ["pointerdown", "wheel", "touchstart", "keydown", "pagehide"]) {
    window.addEventListener(event, () => reflow.disconnect(), {passive: true});
  }
  if (document.activeElement.matches(anchors)) reflow.observe(document.activeElement);
  page.addEventListener("click", event => {
    const link = event.target.closest("[data-topic-filter], .fl-start-actions a");
    if (!link || !isOrdinaryClick(event)) return;
    const target = document.getElementById(link.hash.slice(1));
    topic = link.dataset.topicFilter ?? target.closest(".fl-group").id;
    scoped = false;
    input.value = "";
    filter();
    // Publish the fragment and its filter together. A reload can interrupt the
    // asynchronous hashchange from a native anchor after the rows are visible.
    try {
      if (location.hash === link.hash) remember();
      else history.pushState({...history.state, featureDirectory: currentState()}, "", link.hash);
    } catch { return; } // Fall back to the normal anchor when history is unavailable.
    event.preventDefault();
    if (target.matches("details")) {
      target.open = true;
      focusDestination(target.querySelector("summary"));
    } else focusDestination(target);
  });
  page.addEventListener("click", event => {
    if (!event.target.closest("[data-topic-reset]") || !isOrdinaryClick(event)) return;
    // Keep the original filtered chapter as a separate Back destination.
    if (input.value || topic) {
      event.preventDefault();
      history.pushState({...history.state, featureDirectory: {query: "", topic: "", sample: shown}}, "", "#fl-featured-title");
      reset();
      focusDestination(document.getElementById("fl-featured-title"));
    }
  });
  // A navigation shortcut can reach a directory hidden by the current search.
  document.addEventListener("click", event => {
    if (!isOrdinaryClick(event)) return;
    const link = event.target.closest(".site-header a, .site-footer a");
    if (!link || link.pathname !== location.pathname || !["#web-tools", "#iphone-features", "#fl-other-title"].includes(link.hash)) return;
    if (!input.value && !topic) return;
    event.preventDefault();
    history.pushState({...history.state}, "", link.hash);
    reset();
    const target = document.querySelector(link.hash);
    focusDestination(target);
  });
  page.querySelector(".fl-shortcuts").addEventListener("click", event => {
    if (isOrdinaryClick(event) && event.target.closest(".fl-start-links a")) reset();
  });
  document.addEventListener("click", event => {
    if (!isOrdinaryClick(event)) return;
    const link = event.target.closest("a");
    if (!link || link.hasAttribute("data-zoom")) return;
    const destination = new URL(link.href);
    if (dinnerFoods && (link === matchesLink || link === firstResult)) {
      // Only fixed catalog IDs cross pages. Neither URLs nor requests contain the search text.
      try {
        sessionStorage.setItem("roominthecart:feature-directory:dinner", JSON.stringify({
          path: destination.pathname, foods: dinnerFoods,
        }));
        destination.searchParams.set("from", "features");
        link.href = destination.href;
      } catch { /* The ingredient finder can also be used without browser storage. */ }
    }
    if (destination.origin === location.origin && destination.pathname === location.pathname) return;
    // The same guide may appear in several sections. Remember this particular
    // link in the history entry even if Back has to reconstruct the document.
    const origin = page.contains(link) ? {
      index: [...page.querySelectorAll("a")].indexOf(link),
      path: destination.pathname,
      top: link.getBoundingClientRect().top,
      scrollMode: history.scrollRestoration,
    } : null;
    try {
      history.replaceState({...history.state, directoryOrigin: origin}, "");
      // This directory entry restores its tapped row. A native fragment restore
      // can otherwise replace that position long after pageshow in WebKit.
      if (origin) history.scrollRestoration = "manual";
    }
    catch { /* Native keyboard navigation remains available. */ }
    if (!origin || destination.origin !== location.origin) return;
    try {
      sessionStorage.setItem(returnKey, JSON.stringify({
        ...currentState(), directory: location.pathname, guide: destination.pathname,
      }));
    } catch { /* Browser Back still restores the feature directory's own history. */ }
  });
  languageLink?.addEventListener("click", event => {
    if (!isOrdinaryClick(event) || (!input.value && !topic && !shown)) return;
    const destination = new URL(languageLink.href);
    const target = document.getElementById(destination.hash.slice(1));
    if (!target || target.closest("[hidden]")) destination.hash = topic || "topics";
    try {
      sessionStorage.setItem(transferKey, JSON.stringify({...currentState(), destination: destination.pathname}));
      destination.searchParams.set("continue", "search");
    } catch { /* An ordinary localized anchor still opens the corresponding task. */ }
    languageLink.href = destination.href;
  });
  function openTarget() {
    const target = document.getElementById(location.hash.slice(1));
    const feature = target?.closest(".fl-feature");
    if (feature && !feature.hidden) feature.open = true;
  }
  window.addEventListener("hashchange", () => {
    // A fresh bookmark within the current document can point outside the active filter.
    // On Back or Forward the saved entry already describes the shopper's search.
    const target = document.getElementById(location.hash.slice(1));
    if (!history.state?.featureDirectory && (input.value || topic) &&
        target?.closest(".fl-group, .fl-other, .fl-topic-nav") && !target.getClientRects().length) {
      reset();
      target.scrollIntoView();
    }
    remember();
    openTarget();
    if (target === input || target?.matches(".fl-group, .fl-task")) focusDestination(target);
  });
  // Browser history records the state for each topic, search and dialog entry.
  window.addEventListener("popstate", event => {
    if (!event.state?.featureDirectory) return;
    showSample(event.state.featureDirectory.sample);
    input.value = event.state.featureDirectory.query;
    topic = event.state.featureDirectory.topic;
    scoped = Boolean(topic && event.state.featureDirectory.scoped);
    filter();
    openTarget();
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted && performance.getEntriesByType("navigation")[0]?.type !== "back_forward") return;
    const origin = history.state?.directoryOrigin;
    if (!origin) return;
    const link = page.querySelectorAll("a")[origin.index];
    if (link?.pathname !== origin.path || link.closest("[hidden]")) {
      history.scrollRestoration = origin.scrollMode || "auto";
      return;
    }
    const detail = link.closest("details");
    if (detail) detail.open = true;
    link.focus({preventScroll: true});
    function alignOrigin() {
      if (!Number.isFinite(origin.top)) {
        link.scrollIntoView({block: "nearest", behavior: "instant"});
        return;
      }
      const box = link.getBoundingClientRect();
      const padding = getComputedStyle(document.documentElement);
      const first = parseFloat(padding.scrollPaddingTop) || 0;
      const last = innerHeight - (parseFloat(padding.scrollPaddingBottom) || 0) - box.height;
      const top = Math.max(first, Math.min(origin.top, last));
      window.scrollBy({top: box.top - top, behavior: "instant"});
    }
    alignOrigin();
    // Preserve this entry's scroll ownership through native traversal. Return
    // to normal browser history before the reader makes another selection.
    const release = new AbortController();
    function resumeNativeHistory() {
      history.scrollRestoration = origin.scrollMode || "auto";
      release.abort();
    }
    for (const name of ["keydown", "pointerdown", "touchstart", "wheel", "click"]) {
      window.addEventListener(name, resumeNativeHistory, {capture: true, passive: true, signal: release.signal});
    }
    window.addEventListener("pagehide", () => release.abort(), {once: true, signal: release.signal});
    // WebKit can restore the fragment again after pageshow. Once fonts and
    // layout settle, repair only this return and never undo a reader's scroll.
    if (link.closest(".fl-quick")) {
      const hash = location.hash;
      document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!release.signal.aborted && document.activeElement === link && location.hash === hash) alignOrigin();
      })));
    }
  });
  restore();
  filter();
  openTarget();
  form.hidden = false;
  page.querySelector(".fl-topic-search").hidden = false;
})();
