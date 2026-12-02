(() => {
  const demo = document.querySelector("[data-egg-demo]");
  if (!demo) return;

  const results = JSON.parse(demo.dataset.results);
  const choices = demo.querySelector("fieldset");
  const amount = demo.querySelector("[data-amount]");
  const purchase = demo.querySelector("[data-purchase]");
  const explanation = demo.querySelector("[data-explanation]");

  function showSelected() {
    const choice = choices.querySelector("input:checked");
    if (!choice) return;
    const [price, instruction, detail] = results[Number(choice.value)];
    amount.textContent = price;
    purchase.textContent = instruction;
    explanation.textContent = detail;
  }

  choices.hidden = false;
  demo.querySelector("[data-demo-hint]").hidden = false;
  choices.addEventListener("change", showSelected);
  window.addEventListener("pageshow", showSelected);
  showSelected();
})();
