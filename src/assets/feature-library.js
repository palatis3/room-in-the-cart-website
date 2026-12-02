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
  const groups = [...page.querySelectorAll(".fl-group")].map(section => {
    const intro = section.querySelector(".fl-group-intro");
    const topic = [section.dataset.topic, intro.querySelector("h2").textContent, intro.querySelector("p").textContent].join(" ");
    const items = [...section.querySelectorAll(".fl-feature")].map(detail => ({
      detail,
      words: tokens([topic, ...Array.from(detail.children, child => child.textContent), detail.dataset.keywords].join(" ")),
    }));
    return { section, items };
  });
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);
  let beforeSearch;

  function filter() {
    const terms = tokens(input.value);
    clearButton.disabled = input.value.length === 0;
    if (terms.length && !beforeSearch) {
      beforeSearch = new Set(page.querySelectorAll(".fl-feature[open]"));
    }
    let matches = 0;
    for (const { section, items } of groups) {
      let groupCount = 0;
      for (const { detail, words } of items) {
        const matched = terms.every(term => words.some(word => word.startsWith(term)));
        detail.hidden = !matched;
        if (terms.length) detail.open = matched;
        else if (beforeSearch) detail.open = beforeSearch.has(detail);
        if (matched) groupCount++;
      }
      section.hidden = groupCount === 0;
      matches += groupCount;
    }
    if (!terms.length) beforeSearch = undefined;
    page.classList.toggle("fl-filtered", terms.length > 0);
    matchesLink.hidden = !terms.length || !matches;
    if (!matchesLink.hidden) {
      matchesLink.href = "#" + page.querySelector(".fl-feature:not([hidden]) summary").id;
    }
    let message = count.dataset.all;
    if (terms.length) {
      if (!matches) message = count.dataset.none;
      else message = matches === 1 ? count.dataset.one : count.dataset.some;
    }
    count.textContent = message.replace("{n}", matches).replace("{total}", total);
  }

  function clearSearch() {
    input.value = "";
    filter();
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!beforeSearch) return;
    page.querySelector(".fl-feature:not([hidden]) summary")?.focus();
  });
  input.addEventListener("input", filter);
  clearButton.addEventListener("click", () => {
    clearSearch();
    input.focus();
  });
  // A topic link always opens the full topic, even after a narrow search.
  page.querySelector(".fl-topics nav").addEventListener("click", event => {
    if (input.value && event.target.closest("a")) clearSearch();
  });
  filter();
  form.hidden = false;
})();
