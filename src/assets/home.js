const dinnerDemo = document.querySelector("[data-dinner-demo]");

if (dinnerDemo) {
  const diners = dinnerDemo.querySelector(".hp-choices");
  const dinerLabel = dinnerDemo.querySelector("[data-diner-label]");
  const lunch = dinnerDemo.querySelector("[name=reserve-lunch]");
  const missing = dinnerDemo.querySelector("[data-missing]");
  const demand = dinnerDemo.querySelectorAll("[data-demand]");
  const available = dinnerDemo.querySelectorAll("[data-available]");
  const shortfall = dinnerDemo.querySelector("[data-shortfall]");
  const held = dinnerDemo.querySelector("[data-held]");
  const list = dinnerDemo.querySelector("[data-list-link]");
  const listText = list.querySelector("[data-link-text]");
  const summary = dinnerDemo.querySelector("[data-shop-summary]");
  const missingSummary = summary.textContent;
  const language = document.querySelector(".switch-lang");
  const incoming = new URLSearchParams(location.search);

  // A language switch carries only these two public example choices.
  if (incoming.get("diners") === "5") diners.querySelector('[value="5"]').checked = true;
  if (incoming.get("lunch") === "0") lunch.checked = false;

  function pairLanguage() {
    if (!language) return;
    const next = new URL(language.href);
    if (diners.querySelector(":checked").value === "5") next.searchParams.set("diners", "5");
    else next.searchParams.delete("diners");
    if (lunch.checked) next.searchParams.delete("lunch");
    else next.searchParams.set("lunch", "0");
    language.href = next.href;
  }

  function showDinner() {
    const people = diners.querySelector(":checked").value;
    const forDinner = Number(people) * 2;
    const forLunch = lunch.checked ? 2 : 0;
    const toBuy = Math.max(0, forDinner + forLunch - 8);
    dinerLabel.textContent = dinerLabel.dataset.pattern.replace("{people}", people);
    demand.forEach(node => { node.textContent = forDinner; });
    available.forEach(node => { node.textContent = 8 - forLunch; });
    shortfall.textContent = toBuy;
    held.textContent = forLunch;
    missing.textContent = toBuy;
    list.search = toBuy ? "?tortillas=" + toBuy : "";
    listText.textContent = toBuy ? list.dataset.add : list.dataset.open;
    summary.textContent = toBuy ? missingSummary : summary.dataset.covered;
    pairLanguage();
  }

  const navigation = dinnerDemo.querySelector("[data-steps]");
  const tabs = [...navigation.querySelectorAll("a")];
  const panels = [...dinnerDemo.querySelectorAll("[data-step-panel]")];

  function activate(index, focusTarget = null) {
    for (const [number, tab] of tabs.entries()) {
      const selected = number === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[number].hidden = !selected;
    }
    if (focusTarget) {
      history.replaceState(history.state, "", tabs[index].hash);
      focusTarget.focus();
      // Following a step inside the example should land on its answer.
      if (focusTarget === panels[index]) focusTarget.scrollIntoView({block: "start", behavior: "instant"});
      pairLanguage();
    }
  }

  function followFragment() {
    const index = tabs.findIndex(tab => tab.hash === location.hash);
    if (index >= 0 || location.hash === "#taco-night") activate(Math.max(index, 0));
  }

  navigation.setAttribute("role", "tablist");
  tabs.forEach((tab, index) => {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panels[index].id);
    panels[index].setAttribute("role", "tabpanel");
    panels[index].tabIndex = 0;
  });
  dinnerDemo.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const index = tabs.findIndex(tab => link.href === tab.href);
    if (index < 0) return;
    event.preventDefault();
    activate(index, link.closest("[data-step-panel]") ? panels[index] : tabs[index]);
  });
  navigation.addEventListener("keydown", event => {
    const index = tabs.indexOf(event.target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const destinations = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const destination = destinations[event.key];
    activate(destination, tabs[destination]);
  });
  activate(0);
  followFragment();
  window.addEventListener("hashchange", followFragment);

  diners.disabled = false;
  lunch.disabled = false;
  dinnerDemo.querySelector("[data-demo-fallback]").hidden = true;
  dinnerDemo.addEventListener("change", showDinner);
  // The shared navigation resolves the translated fragment at the link. Apply
  // the demo choices afterwards, also for keyboard or modified-click visits.
  for (const event of ["focusin", "pointerdown", "click", "contextmenu"]) {
    document.addEventListener(event, e => {
      if (language && language.contains(e.target)) pairLanguage();
    });
  }
  window.addEventListener("hashchange", () => queueMicrotask(pairLanguage));
  window.addEventListener("pageshow", () => queueMicrotask(showDinner));
  showDinner();
}

// Font loading and the scripted panels can move a landing section after the
// browser's initial fragment jump. Leave scroll restoration and user input alone.
const landingHash = location.hash;
const landingIntro = landingHash === '#taco-night' ? dinnerDemo.querySelector('.hp-demo-intro') :
  landingHash === '#guides' ? document.getElementById('hp-guides-title') :
  landingHash === '#app-highlights' ? document.getElementById('hf-title') : null;
if (landingIntro && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  const pendingJump = new AbortController();
  for (const event of ['pointerdown', 'wheel', 'keydown', 'touchstart', 'hashchange', 'pagehide']) {
    window.addEventListener(event, () => pendingJump.abort(), { passive: true, signal: pendingJump.signal });
  }
  window.addEventListener('pageshow', async event => {
    if (!event.persisted) {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (!pendingJump.signal.aborted && location.hash === landingHash) {
        const intro = landingIntro.getBoundingClientRect();
        const headerBottom = Math.max(0, document.querySelector('.site-header').getBoundingClientRect().bottom);
        if (intro.top < headerBottom || intro.top >= document.documentElement.clientHeight) {
          document.getElementById(landingHash.slice(1)).scrollIntoView({ block: 'start', behavior: 'instant' });
        }
      }
    }
    pendingJump.abort();
  }, { once: true, signal: pendingJump.signal });
}
