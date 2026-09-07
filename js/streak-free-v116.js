/* CRESTELIER — streak-free learner interface.
   Learning progress remains available through completed lessons, XP, coins and certificates. */
(() => {
  'use strict';

  const isStreakCopy = value => /current\s+streak|(?:current\s+)?(?:day|learning|journey)\s*streak|(?:journey|learning)\s+days?/i.test(String(value || ''));
  const remove = element => {
    if (element instanceof Element) element.remove();
  };

  function clearStreakUi(root = document) {
    document.documentElement.classList.add('crestelier-no-streak');

    root.querySelectorAll('.header-stats .stat-item').forEach(item => {
      if (isStreakCopy(item.textContent)) remove(item);
    });
    root.querySelectorAll('.stat-icon.streak').forEach(icon => remove(icon.closest('.stat-item')));
    root.querySelectorAll('.streak-card').forEach(remove);

    [
      '.vl2-metrics > *',
      '.v85-welcome > aside',
      '.v97-snapshot > article',
      '.vlw110-metrics > div',
      '.vlw110-stat',
      '.v83-profile-stats > b'
    ].forEach(selector => root.querySelectorAll(selector).forEach(card => {
      if (isStreakCopy(card.textContent)) remove(card);
    }));

    root.querySelectorAll('.stat-card').forEach(card => {
      const label = card.querySelector('.stat-card-label')?.textContent || '';
      if (/learning\s+journey/i.test(label) && card.querySelector('.stat-card-icon.green')) remove(card);
    });

    // These older screens render achievement/reward cards without stable class names.
    root.querySelectorAll('div, article').forEach(item => {
      const ownText = Array.from(item.childNodes)
        .filter(node => node.nodeType === Node.TEXT_NODE)
        .map(node => node.textContent.trim())
        .join(' ');
      if (/^(On Fire|Build streaks)$/i.test(ownText)) remove(item.parentElement);
    });
  }

  const run = () => clearStreakUi();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();

  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) clearStreakUi(node);
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
