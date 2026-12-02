const dinnerDemo = document.querySelector("[data-dinner-demo]");

if (dinnerDemo) {
  const choices = dinnerDemo.querySelector("fieldset");
  const demand = dinnerDemo.querySelector("[data-demand]");
  const missing = dinnerDemo.querySelector("[data-missing]");
  const arithmetic = dinnerDemo.querySelector("[data-arithmetic]");
  const listLink = dinnerDemo.querySelector("[data-list-link]");

  function showDinner() {
    const diners = Number(choices.querySelector("input:checked").value);
    const tortillasForDinner = diners * 2;
    const availableForDinner = 8 - 2;
    const toBuy = Math.max(0, tortillasForDinner - availableForDinner);
    demand.textContent = tortillasForDinner;
    missing.textContent = toBuy;
    listLink.search = "?tortillas=" + toBuy;
    listLink.textContent = listLink.dataset.label.replace("{count}", toBuy);
    arithmetic.textContent = dinnerDemo.dataset.calculation
      .replace("{diners}", diners)
      .replace("{demand}", tortillasForDinner);
  }

  choices.hidden = false;
  choices.addEventListener("change", showDinner);
  window.addEventListener("pageshow", showDinner);
  showDinner();
}
