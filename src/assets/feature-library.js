(() => {
  const page = document.querySelector(".fl-page");
  if (!page) return;
  const form = page.querySelector(".fl-search");
  const input = form.querySelector("input");
  const clearButton = form.querySelector("[data-clear]");
  const count = form.querySelector("[role=status]");
  const matchesLink = form.querySelector("[data-matches]");
  const normalize = value => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const tokens = value => normalize(value).match(/[\p{L}\p{N}]+/gu) || [];
  const aliases = new Map();
  if (document.documentElement.lang === "es-MX") {
    for (const forms of [["ticket", "tickets", "recibo", "recibos"], ["alacena", "alacenas", "despensa", "despensas"]]) {
      for (const form of forms) aliases.set(form, forms);
    }
  }
  const indexWords = text => tokens(text).flatMap(word => aliases.get(word) || [word]);
  const groups = [...page.querySelectorAll(".fl-group")].map(section => {
    const topic = section.dataset.topic;
    const items = [...section.querySelectorAll(".fl-feature")].map(detail => ({
      detail,
      words: indexWords([topic, ...Array.from(detail.children, child => child.textContent), detail.dataset.keywords].join(" ")),
      keywords: indexWords(detail.dataset.keywords || ""),
      summary: detail.querySelector("summary"),
    }));
    return { section, items };
  });
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);
  const directory = page.querySelector(".fl-directory");
  const tasks = [...directory.querySelectorAll("li")].map(row => {
    const link = row.querySelector("a");
    const task = row.closest(".fl-task").querySelector("h2").textContent;
    const kind = row.closest(".fl-kind").querySelector("h3").textContent;
    return { row, link, words: indexWords([task, kind, row.dataset.keywords, link.textContent].join(" ")) };
  });
  let beforeSearch;
  let firstResult;
  const transferKey = "roominthecart:feature-search:switch";
  const languageLink = document.querySelector(".switch-lang");

  // History belongs to this visit; only an explicit language switch transfers the query.
  function rememberQuery() {
    if ((history.state?.featureSearch || "") === input.value) return;
    try {
      history.replaceState({...history.state, featureSearch: input.value}, "");
    } catch { /* Filtering still works with unavailable history storage. */ }
  }

  function restoreQuery() {
    let query = history.state?.featureSearch;
    const address = new URL(location.href);
    if (address.searchParams.get("continue") !== "search") {
      if (typeof query === "string") input.value = query;
      return;
    }
    try {
      const transfer = JSON.parse(sessionStorage.getItem(transferKey));
      if (transfer?.destination === location.pathname) {
        sessionStorage.removeItem(transferKey);
        query = transfer.query;
      }
    } catch { /* The directory can still restore this visit from browser history. */ }
    if (typeof query === "string") input.value = query;
    address.searchParams.delete("continue");
    history.replaceState({...history.state, featureSearch:input.value}, "", address);
  }

  languageLink?.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;
    rememberQuery();
    const destination = new URL(languageLink.href);
    if (!input.value) return;
    if (!destination.hash ||
        document.getElementById(destination.hash.slice(1))?.closest("[hidden]")) {
      destination.hash = "topics";
      languageLink.href = destination.href;
    }
    try {
      sessionStorage.setItem(transferKey, JSON.stringify({
        destination:destination.pathname, query:input.value,
      }));
      destination.searchParams.set("continue", "search");
      languageLink.href = destination.href;
    } catch { /* Follow the ordinary localized link when storage is unavailable. */ }
  });
  window.addEventListener("pagehide", rememberQuery);
  input.addEventListener("input", rememberQuery);

  function filter() {
    const terms = tokens(input.value);
    clearButton.disabled = input.value.length === 0;
    if (terms.length && !beforeSearch) {
      beforeSearch = new Set(page.querySelectorAll(".fl-feature[open]"));
    }
    let matches = 0;
    firstResult = undefined;
    let keywordResult;
    const containsTerms = words => terms.every(term => words.some(word => word.startsWith(term)));
    for (const { section, items } of groups) {
      let groupCount = 0;
      for (const { detail, words, keywords, summary } of items) {
        const matched = containsTerms(words);
        detail.hidden = !matched;
        if (terms.length) detail.open = matched;
        else if (beforeSearch) detail.open = beforeSearch.has(detail);
        if (matched) {
          groupCount++;
          firstResult ??= summary;
          if (terms.length && containsTerms(keywords)) keywordResult ??= summary;
        }
      }
      section.hidden = groupCount === 0;
      matches += groupCount;
    }
    let firstTask;
    for (const { row, link, words } of tasks) {
      row.hidden = !containsTerms(words);
      if (!row.hidden) {
        matches++;
        firstTask ??= link;
      }
    }
    for (const block of directory.querySelectorAll(".fl-kind, .fl-task")) {
      block.hidden = !block.querySelector("li:not([hidden])");
    }
    directory.hidden = !firstTask;
    if (!terms.length) beforeSearch = undefined;
    page.classList.toggle("fl-filtered", terms.length > 0);
    page.classList.toggle("fl-show-results", terms.length > 0 && matches > 0);
    matchesLink.hidden = !terms.length || !matches;
    if (!matchesLink.hidden) {
      firstResult = keywordResult || firstTask || firstResult;
      matchesLink.href = "#" + firstResult.id;
      matchesLink.querySelector("[data-result-title]").textContent = firstResult.firstElementChild.textContent;
    }
    let message = count.dataset.all;
    if (terms.length) {
      if (!matches) message = count.dataset.none;
      else message = matches === 1 ? count.dataset.one : count.dataset.some;
    }
    count.textContent = message.replace("{n}", matches).replace("{total}", total).replace("{tasks}", tasks.length);
  }

  function clearSearch() {
    input.value = "";
    rememberQuery();
    filter();
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!beforeSearch) return;
    firstResult?.focus();
  });
  input.addEventListener("input", filter);
  clearButton.addEventListener("click", () => {
    clearSearch();
    input.focus();
  });
  // A topic link always opens the full topic, even after a narrow search.
  page.querySelector(".fl-topic-nav").addEventListener("click", event => {
    if (input.value && event.target.closest("a")) clearSearch();
  });
  restoreQuery();
  filter();
  form.hidden = false;
  if (input.value && document.getElementById(location.hash.slice(1))?.closest("[hidden]")) {
    history.replaceState(history.state, "", "#topics");
    page.querySelector("#topics").scrollIntoView();
  }
})();
