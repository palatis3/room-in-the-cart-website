// Carry only choices from the fictional examples into the translated page.
(() => {
  const switchLink = document.querySelector('.switch-lang');
  const week = document.querySelector('.hh-week-panel');
  const cupboard = document.querySelector('.hh-cupboard-choice');
  if (!switchLink || !week || !cupboard) return;

  const dinners = [...week.querySelectorAll('input[type="checkbox"]')];
  const replies = [...cupboard.querySelectorAll('input[type="radio"]')];
  const params = new URLSearchParams(location.search);
  if (params.has('skip')) {
    const skipped = params.get('skip').split(',');
    for (const dinner of dinners) dinner.checked = skipped.includes(dinner.value);
  }
  const reply = replies.find(input => input.value === params.get('reply'));
  if (reply) reply.checked = true;

  function updateDestination() {
    const target = new URL(switchLink.href);
    const skipped = dinners.filter(input => input.checked).map(input => input.value);
    if (skipped.length) target.searchParams.set('skip', skipped.join(','));
    else target.searchParams.delete('skip');
    const selected = replies.find(input => input.checked);
    if (selected && !selected.defaultChecked) target.searchParams.set('reply', selected.value);
    else target.searchParams.delete('reply');
    switchLink.href = target.href;
  }

  // The site-wide switch first updates the fragment on the link itself.
  // At the document bubble stage the destination already has that fragment.
  for (const event of ['focusin', 'pointerdown', 'click', 'contextmenu', 'auxclick']) {
    document.addEventListener(event, e => {
      if (switchLink.contains(e.target)) updateDestination();
    });
  }
  week.addEventListener('change', updateDestination);
  cupboard.addEventListener('change', updateDestination);
  updateDestination();
})();
