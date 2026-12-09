(() => {
  const page = document.querySelector(".fl-page");
  if (!page) return;
  const form = page.querySelector(".fl-search");
  const input = form.querySelector("input");
  const clearButton = form.querySelector("[data-clear]");
  const count = form.querySelector("[role=status]");
  const matchesLink = form.querySelector("[data-matches]");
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
  const normalize = text => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  function indexWords(text) {
    return [...new Set(text.split(" ").flatMap(word => aliases.get(word) || [word]))];
  }
  const features = groups.flatMap(group => [...group.querySelectorAll(".fl-feature")].map(detail => ({
    group, detail, link: detail.querySelector("summary"),
    words: indexWords(detail.dataset.index), keywords: indexWords(detail.dataset.keywords),
  })));
  const tasks = [...directory.querySelectorAll("li")].map(row => ({
    row, link: row.querySelector("a"), words: indexWords(row.dataset.index),
  }));
  let topic = "";
  let beforeSearch;
  let firstResult;

  // Keep private queries out of URLs and request logs. Normal history traversal
  // restores its own entry. A deliberate language or guide link gets a one-use
  // handoff even if the browser discarded the previous document.
  function currentState() {
    return {query: input.value, topic};
  }
  function remember() {
    const state = currentState();
    const previous = history.state?.featureDirectory;
    if (previous?.query === state.query && previous.topic === state.topic) return;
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
      const transfer = readTransfer(returnKey);
      const from = new URL(document.referrer);
      if (transfer?.directory === location.pathname && from.origin === location.origin && from.pathname === transfer.guide) {
        state = transfer;
        consumeTransfer(returnKey);
      }
    }
    input.value = state?.query ?? history.state?.featureSearch ?? "";
    topic = groups.some(group => group.id === state?.topic) ? state.topic : "";
    remember();
  }

  function filter() {
    const terms = normalize(input.value).match(/[\p{L}\p{N}]+/gu) || [];
    const searching = terms.length > 0;
    const contains = words => terms.every(term => words.some(word => word.startsWith(term)));
    let matches = 0;
    let firstKeyword;
    let firstFeature;
    let firstTask;
    if (searching && !beforeSearch) beforeSearch = new Set(page.querySelectorAll(".fl-feature[open]"));

    for (const {group, detail, link, words, keywords} of features) {
      const matched = (!topic || topic === group.id) && contains(words);
      detail.hidden = !matched;
      if (searching) detail.open = matched;
      else if (beforeSearch) detail.open = beforeSearch.has(detail);
      if (matched) {
        matches++;
        firstFeature ??= link;
        if (searching && contains(keywords)) firstKeyword ??= link;
      }
    }
    if (!searching) beforeSearch = undefined;
    for (const section of groups) section.hidden = !section.querySelector(".fl-feature:not([hidden])");
    for (const {row, link, words} of tasks) {
      row.hidden = Boolean(topic) || !contains(words);
      if (!row.hidden) {
        matches++;
        firstTask ??= link;
      }
    }
    other.hidden = !firstTask;
    for (const section of directory.querySelectorAll(".fl-task, .fl-kind")) {
      section.hidden = !section.querySelector("li:not([hidden])");
    }
    for (const link of topicLinks) {
      if (link.dataset.topicFilter === topic) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    clearButton.disabled = !input.value && !topic;
    page.classList.toggle("fl-filtered", searching);
    page.classList.toggle("fl-topic-selected", Boolean(topic));
    topicNav.hidden = searching && !topic && matches > 0;
    firstResult = firstKeyword || firstFeature || firstTask;
    matchesLink.hidden = !searching || !firstResult;
    if (!matchesLink.hidden) {
      matchesLink.href = "#" + firstResult.id;
      matchesLink.querySelector("[data-result-title]").textContent = firstResult.firstElementChild.textContent;
    }
    const message = !searching && !topic ? count.dataset.all
      : !matches ? count.dataset.none : matches === 1 ? count.dataset.one : count.dataset.some;
    count.textContent = message.replace("{n}", matches).replace("{total}", features.length).replace("{tasks}", tasks.length);
  }

  function reset() {
    input.value = "";
    topic = "";
    filter();
    remember();
  }
  function isOrdinaryClick(event) {
    return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!matchesLink.hidden) firstResult.focus();
    else if (!input.value.trim()) {
      topicNav.querySelector('[aria-current="true"]').focus();
    } else input.focus();
  });
  input.addEventListener("input", () => {
    filter();
    remember();
  });
  clearButton.addEventListener("click", () => {
    reset();
    input.focus();
  });
  topicNav.addEventListener("click", event => {
    const link = event.target.closest("[data-topic-filter]");
    if (!link || !isOrdinaryClick(event)) return;
    topic = link.dataset.topicFilter;
    input.value = "";
    filter();
    // Publish the fragment and its filter together. A reload can interrupt the
    // asynchronous hashchange from a native anchor after the rows are visible.
    try {
      if (location.hash === link.hash) remember();
      else history.pushState({...history.state, featureDirectory: currentState()}, "", link.hash);
    } catch { return; } // Fall back to the normal anchor when history is unavailable.
    event.preventDefault();
    const target = document.getElementById(link.hash.slice(1));
    target.focus({preventScroll: true});
    target.scrollIntoView();
  });
  page.querySelector(".fl-shortcuts").addEventListener("click", event => {
    if (isOrdinaryClick(event) && event.target.closest("a")) reset();
  });
  page.addEventListener("click", event => {
    if (!isOrdinaryClick(event)) return;
    const link = event.target.closest("a");
    if (!link || link.hasAttribute("data-zoom")) return;
    const destination = new URL(link.href);
    if (destination.origin !== location.origin || destination.pathname === location.pathname) return;
    try {
      sessionStorage.setItem(returnKey, JSON.stringify({
        ...currentState(), directory: location.pathname, guide: destination.pathname,
      }));
    } catch { /* Browser Back still restores the feature directory's own history. */ }
  });
  languageLink?.addEventListener("click", event => {
    if (!isOrdinaryClick(event) || (!input.value && !topic)) return;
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
    remember();
    openTarget();
  });
  // Browser history records the state for each topic, search and dialog entry.
  window.addEventListener("popstate", event => {
    if (!event.state?.featureDirectory) return;
    input.value = event.state.featureDirectory.query;
    topic = event.state.featureDirectory.topic;
    filter();
    openTarget();
  });
  restore();
  filter();
  openTarget();
  form.hidden = false;
})();
