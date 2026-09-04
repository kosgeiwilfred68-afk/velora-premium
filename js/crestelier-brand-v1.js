/* CRESTELIER visual brand layer. Keeps existing account, progress and data keys untouched. */
(() => {
  if (window.CrestelierBrand) return;

  const asset = 'assets/crestelier-mark-v1.png';
  const blockedParents = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE']);
  let queued = false;
  const pendingRoots = new Set();

  const replaceBrand = value => {
    if (typeof value !== 'string' || !/ve lora|velora|cryptohub|\bvlc\b/i.test(value)) return value;
    return value
      .replace(/VE LORA COINS ACADEMY/gi, 'CRESTELIER COINS ACADEMY')
      .replace(/VE LORA CRYPTOHUB ACADEMY/gi, 'CRESTELIER CRYPTO ACADEMY')
      .replace(/VE LORA CRYPTOHUB/gi, 'CRESTELIER ACADEMY')
      .replace(/VE LORA CONTROL CENTER/gi, 'CRESTELIER CONTROL CENTER')
      .replace(/VE LORA COIN(S)?/gi, (_, plural) => plural ? 'CRESTELIER CREDITS' : 'CRESTELIER CREDIT')
      .replace(/VE LORA ACADEMY/gi, 'CRESTELIER ACADEMY')
      .replace(/VE LORA/gi, 'CRESTELIER')
      .replace(/\bVelora\b/g, 'Crestelier')
      .replace(/\bvelora\b/g, 'crestelier')
      .replace(/CryptoHub Academy/g, 'Crypto Academy')
      .replace(/\bVLC\b/g, 'CLC');
  };

  const eligibleText = node => {
    const parent = node.parentElement;
    return Boolean(parent && !blockedParents.has(parent.tagName) && !parent.isContentEditable && parent.closest('[data-brand-preserve]') === null);
  };

  const replaceText = node => {
    if (!node || node.nodeType !== Node.TEXT_NODE || !eligibleText(node)) return;
    const next = replaceBrand(node.nodeValue);
    if (next !== node.nodeValue) node.nodeValue = next;
  };

  const updateImages = root => {
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('img[src*="ve-lora-mark"], img[data-crestelier-mark]').forEach(image => {
      if (image.getAttribute('src') !== asset) image.setAttribute('src', asset);
      image.setAttribute('alt', 'CRESTELIER');
      image.dataset.crestelierMark = 'true';
    });
    scope.querySelectorAll('link[rel~="icon"][href*="ve-lora-mark"]').forEach(link => link.setAttribute('href', asset));
  };

  const updateMetadata = () => {
    if (document.title) document.title = replaceBrand(document.title);
    document.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"], meta[name="twitter:title"], meta[name="twitter:description"]').forEach(meta => {
      const current = meta.getAttribute('content') || '';
      const next = replaceBrand(current);
      if (next !== current) meta.setAttribute('content', next);
    });
  };

  const applyRoot = root => {
    if (!root || (root.nodeType !== Node.DOCUMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE && root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.TEXT_NODE)) return;
    if (root.nodeType === Node.TEXT_NODE) {
      replaceText(root);
    } else {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(replaceText);
      updateImages(root);
      if (root.nodeType === Node.ELEMENT_NODE) {
        ['alt', 'aria-label', 'title'].forEach(attribute => {
          if (root.hasAttribute(attribute)) {
            const current = root.getAttribute(attribute) || '';
            const next = replaceBrand(current);
            if (next !== current) root.setAttribute(attribute, next);
          }
        });
      }
    }
  };

  const apply = () => {
    document.documentElement.classList.add('crestelier-brand');
    updateMetadata();
    applyRoot(document);
    document.querySelectorAll('[alt], [aria-label], [title]').forEach(element => {
      ['alt', 'aria-label', 'title'].forEach(attribute => {
        if (!element.hasAttribute(attribute)) return;
        const current = element.getAttribute(attribute) || '';
        const next = replaceBrand(current);
        if (next !== current) element.setAttribute(attribute, next);
      });
    });
  };

  const flush = () => {
    queued = false;
    const roots = [...pendingRoots];
    pendingRoots.clear();
    roots.forEach(applyRoot);
    updateMetadata();
  };

  const queue = root => {
    if (root) pendingRoots.add(root.nodeType === Node.TEXT_NODE ? root : root);
    if (queued) return;
    queued = true;
    requestAnimationFrame(flush);
  };

  const start = () => {
    apply();
    const observer = new MutationObserver(records => {
      records.forEach(record => {
        if (record.type === 'characterData') queue(record.target);
        record.addedNodes.forEach(node => queue(node));
      });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  };

  window.CrestelierBrand = { apply, name: 'CRESTELIER', mark: asset };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
