// Only the production worker with its dedicated aggregate store advertises this metric.
export function startPackCounts(section) {
  const navigation = performance.getEntriesByType?.('navigation')[0];
  const enabled = navigation?.serverTiming?.some((metric) => metric.name === 'pack-counts');
  const locale = section.dataset.locale;
  if (!enabled || !['en-US', 'es-MX'].includes(locale) || navigator.webdriver ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  section.querySelector('[data-pack-counts-note]').hidden = false;
  function count(action) {
    return fetch('/_counts/pack/' + locale + '/' + action, {
      method: 'POST',
      headers: { 'X-Pack-Count': '1' },
      mode: 'same-origin',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      cache: 'no-store',
      keepalive: true,
    }).then((response) => response.status === 204).catch(() => false);
  }

  const ready = count('ready');
  let submitted = false;
  return function countFirstComparison() {
    if (submitted) return;
    submitted = true;
    // A completion always follows a successfully recorded ready load.
    ready.then((counted) => { if (counted) count('completed'); });
  };
}
