import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../js/route-position-v113.js', import.meta.url), 'utf8');
const stored = new Map();
const contentArea = { dataset: {}, scrollHeight: 0, clientHeight: 0, scrollTop: 0 };
const document = {
  readyState: 'complete',
  scrollingElement: { scrollTo: () => {} },
  getElementById: id => id === 'content-area' ? contentArea : null,
  querySelector: selector => selector === '.main-content' ? null : null,
  addEventListener: () => {}
};
const window = {
  navigateTo: view => `navigated:${view}`,
  renderSimulator: () => 'background simulator completed',
  renderMarketOverview: () => 'background market completed',
  addEventListener: () => {},
  scrollTo: () => {}
};

class MutationObserver {
  constructor() {}
  observe() {}
}

vm.runInNewContext(source, {
  window,
  document,
  sessionStorage: {
    getItem: key => stored.get(key) || null,
    setItem: (key, value) => stored.set(key, value),
    removeItem: key => stored.delete(key)
  },
  MutationObserver,
  performance: { getEntriesByType: () => [] },
  requestAnimationFrame: callback => callback(),
  setTimeout: () => 1,
  Date,
  Number,
  String,
  JSON
}, { filename: 'route-position-v113.js' });

assert.equal(window.navigateTo('market'), 'navigated:market');
assert.equal(contentArea.dataset.vlRoute, 'market', 'a learner navigation must own the active route');
const beforeBackgroundRender = contentArea.dataset.vlRoute;

window.renderSimulator();
window.renderMarketOverview();

assert.equal(contentArea.dataset.vlRoute, beforeBackgroundRender, 'background renderer work must not change the active route');
const saved = JSON.parse(stored.get('vl-route-position-v113'));
assert.equal(saved.view, 'market', 'background renderer work must not overwrite the saved route');

console.log(JSON.stringify({ passed: true, activeRoute: contentArea.dataset.vlRoute, backgroundRenderersChangedRoute: false }));
