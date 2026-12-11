// Copy only the published address on request. The mail link also works on its own.
(() => {
  const button = document.querySelector('.contact-copy');
  if (!button || !navigator.clipboard?.writeText) return;
  const address = document.querySelector('.contact-address').textContent.trim();
  const status = document.querySelector('.copy-status');
  button.hidden = false;
  button.addEventListener('click', async () => {
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(address);
      status.textContent = status.dataset.copied;
    } catch {
      status.textContent = status.dataset.fallback;
    }
  });
})();
