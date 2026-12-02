const challenge = document.getElementById('pack-challenge');
if (challenge) {
  const rounds = [...challenge.querySelectorAll('[data-round]')];
  const receipt = challenge.querySelector('[data-receipt]');
  const choices = [...receipt.querySelectorAll('[data-receipt-pick]')];
  const status = challenge.querySelector('[data-sc-status]');
  let current = 0;

  function show(panel) {
    for (const round of rounds) round.hidden = round !== panel;
    receipt.hidden = panel !== receipt;
    status.textContent = '';
    panel.querySelector('h3').focus();
  }

  challenge.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const round = rounds[current];
    if (button.hasAttribute('data-pick')) {
      for (const ticket of round.querySelectorAll('[data-pick]')) ticket.setAttribute('aria-pressed', String(ticket === button));
      choices[current].textContent = button.dataset.pick;
      const reveal = round.querySelector('[data-reveal]');
      reveal.hidden = false;
      status.textContent = reveal.querySelector('p').innerText;
    } else if (button.hasAttribute('data-next') && choices[current].textContent) {
      current++;
      show(rounds[current] || receipt);
    } else if (button.hasAttribute('data-replay')) {
      current = 0;
      for (const round of rounds) {
        round.querySelector('[data-reveal]').hidden = true;
        for (const ticket of round.querySelectorAll('[data-pick]')) ticket.setAttribute('aria-pressed', 'false');
      }
      for (const choice of choices) choice.textContent = '';
      show(rounds[0]);
    }
  });
  challenge.querySelector('[data-worked]').hidden = true;
  challenge.querySelector('[data-game]').hidden = false;
}
