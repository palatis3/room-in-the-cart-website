const dinnerDemo = document.querySelector("[data-dinner-demo]");

if (dinnerDemo) {
  const diners = dinnerDemo.querySelector(".hp-choices");
  const dinerLabel = dinnerDemo.querySelector("[data-diner-label]");
  const lunch = dinnerDemo.querySelector("[name=reserve-lunch]");
  const missing = dinnerDemo.querySelector("[data-missing]");
  const demand = dinnerDemo.querySelector("[data-demand]");
  const held = dinnerDemo.querySelector("[data-held]");
  const list = dinnerDemo.querySelector("[data-list-link]");
  const listText = list.querySelector("[data-link-text]");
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
    demand.textContent = forDinner;
    held.textContent = forLunch;
    missing.textContent = toBuy;
    list.search = toBuy ? "?tortillas=" + toBuy : "";
    listText.textContent = toBuy ? list.dataset.add : list.dataset.open;
    pairLanguage();
  }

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
