// Use normal image links when a browser doesn't support modal dialogs.
const dialog = document.querySelector('#screen-dialog');
let trigger;
if (dialog && typeof dialog.showModal === 'function') {
  document.querySelectorAll('a[data-zoom]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const image = dialog.querySelector('img');
      image.src = link.href;
      const thumbnail = link.querySelector('img') || Array.from(document.images).find(item => item.src === link.href);
      image.alt = link.dataset.zoomAlt || thumbnail?.alt || link.getAttribute('aria-label') || link.textContent.trim();
      trigger = link;
      dialog.showModal();
    });
  });
  dialog.querySelector('[data-close-zoom]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => trigger?.focus());
}

const menu = document.querySelector('.site-menu');
if (menu) {
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('.site-menu a')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
}

document.querySelectorAll('[data-print-guide]').forEach(button => {
  button.addEventListener('click', () => window.print());
});
