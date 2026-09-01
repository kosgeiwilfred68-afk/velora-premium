import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../js/trading-desk-v5.js', import.meta.url), 'utf8');
let state = {
  plan: 'explorer',
  paper: { cash: 50000, holdings: { BTC: 0, ETH: 0, SOL: 0, BNB: 0 }, orders: [] }
};

const contentArea = { dataset: {}, innerHTML: '' };
const amountInput = { value: '0.1' };
const document = {
  activeElement: null,
  getElementById(id) {
    if (id === 'content-area') return contentArea;
    if (id === 'vlt-amount') return amountInput;
    return null;
  },
  querySelector: () => null,
  querySelectorAll: () => []
};

const window = {
  vlRouteIsActive: route => route === 'simulator',
  vlApp: {
    read: () => state,
    save: next => { state = next; }
  },
  toast: () => {},
  v115RefreshLedger: () => {}
};

vm.runInNewContext(source, {
  window,
  document,
  console,
  Date,
  Math,
  Number,
  String,
  Object,
  Array,
  Intl,
  setInterval: () => 1,
  clearInterval: () => {},
  queueMicrotask: fn => fn(),
  alert: () => {}
}, { filename: 'trading-desk-v5.js' });

assert.equal(window.vltOrder(), true, 'a valid Explorer buy should fill');
const afterBuy = state.paper.cash;
assert(afterBuy < 50000, 'a buy must reduce virtual cash');
assert.equal(state.paper.holdings.BTC, 0.1, 'a buy must increase the Bitcoin holding');
assert(state.paper.orders[0].cashChange < 0, 'a buy receipt must show a negative cash movement');

window.vltSide('sell');
amountInput.value = '0.1';
assert.equal(window.vltOrder(), true, 'a held Explorer position should be sellable');
const afterSell = state.paper.cash;
assert(afterSell > afterBuy, 'a sell must credit virtual cash rather than reduce it');
assert.equal(state.paper.holdings.BTC, 0, 'a sell must reduce the Bitcoin holding');
assert(state.paper.orders[0].cashChange > 0, 'a sell receipt must show a positive cash movement');
assert.equal(state.paper.orders.length, 2, 'each fill must create a separate receipt');
assert.equal((contentArea.innerHTML.match(/vlt-big-chart/g) || []).length, 1, 'Explorer must render one full Bitcoin chart');
assert.equal((contentArea.innerHTML.match(/vlt-mini-chart/g) || []).length, 0, 'Explorer must not render a duplicate Bitcoin mini-chart');

console.log(JSON.stringify({
  passed: true,
  buyCash: afterBuy,
  sellCash: afterSell,
  finalBtc: state.paper.holdings.BTC,
  receipts: state.paper.orders.length
}));
