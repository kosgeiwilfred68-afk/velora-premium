/* Crestelier Learning Days (formerly VE LORA): a fair, cumulative record of days with completed learning. */
(() => {
  const token = () => localStorage.getItem('velora-session-token');
  const cacheKey = userId => `velora-streak-v117:${userId}`;
  const phrases = [
    [/\bjourney days?\b/gi, match => `Learning Day${/s$/i.test(match) ? 's' : ''}`],
    [/\bday learning streak\b/gi, 'Learning Days'],
    [/\bcurrent streak\b/gi, 'Learning Days'],
    [/\bday streak\b/gi, 'Learning Days'],
    [/\bstudy streak\b/gi, 'Learning Days'],
    [/\blearning streak\b/gi, 'Learning Days'],
    [/\b7-day learning streak\b/gi, '7 Learning Days']
  ];

  function relabel(root = document.body) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const tag = node.parentElement?.tagName;
        return tag && !['SCRIPT', 'STYLE', 'CODE', 'PRE'].includes(tag) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      let value = node.nodeValue;
      for (const [expression, replacement] of phrases) value = value.replace(expression, replacement);
      if (value !== node.nodeValue) node.nodeValue = value;
    }
  }

  function apply(streak, user) {
    const current = Math.max(0, Number(streak?.current) || 0);
    if (window.vlDashboardState) {
      window.vlDashboardState = {
        ...window.vlDashboardState,
        streak: current,
        bestStreak: current,
        todayActive: Boolean(streak?.todayActive)
      };
    }
    if (user?.id) {
      localStorage.setItem(cacheKey(user.id), JSON.stringify({
        ...streak,
        current,
        best: current,
        countsCalendarDays: false,
        capturedAt: Date.now()
      }));
    }
    document.querySelectorAll('.stat-icon.streak + span').forEach(label => {
      label.textContent = `${current} Learning Day${current === 1 ? '' : 's'}`;
    });
    relabel();
  }

  async function refresh() {
    if (!token()) return;
    try {
      const response = await fetch('/api/me', { headers: { authorization: `Bearer ${token()}` } });
      const payload = await response.json();
      if (response.ok && payload?.streak) apply(payload.streak, payload.user);
    } catch {
      // The page stays usable offline; the next authenticated refresh will reconcile the count.
    }
  }

  let scheduled = false;
  const observer = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      relabel();
    });
  });

  function start() {
    relabel();
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    refresh();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
