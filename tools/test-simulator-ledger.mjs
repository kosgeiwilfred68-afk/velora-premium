import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../js/trading-desk-v5.js', import.meta.url), 'utf8');
const platformSource = await readFile(new URL('../js/platform-application.js', import.meta.url), 'utf8');
const ledgerSource = await readFile(new URL('../js/simulator-ledger-v115.js', import.meta.url), 'utf8');
const dashboardSource = await readFile(new URL('../velora-dashboard-upgraded.html', import.meta.url), 'utf8');
const bundleSource = await readFile(new URL('../js/platform-bundle-v114.js', import.meta.url), 'utf8');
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
    save: next => { state = next; },
    replacePaper: paper => { state = { ...state, paper }; }
  },
  toast: () => {},
  v115RefreshLedger: () => {}
};
const localStorage = {
  getItem: key => key === 'velora-session-token' ? 'test-token' : null,
  removeItem: () => {}
};
const fetch = async (_url, options={}) => {
  const input=JSON.parse(options.body||'{}'),current=state.paper,amount=Number(input.amount),price=Number(input.price),notional=amount*price,fee=Number((notional*.001).toFixed(8)),cashBefore=Number(current.cash),holdingBefore=Number(current.holdings[input.symbol]||0),cashAfter=Number((input.side==='buy'?cashBefore-notional-fee:cashBefore+notional-fee).toFixed(8)),holdingAfter=Number((input.side==='buy'?holdingBefore+amount:holdingBefore-amount).toFixed(8)),order={id:`test-${current.orders.length+1}`,side:input.side,symbol:input.symbol,amount,price,fee,notional,cashBefore,cashAfter,cashChange:cashAfter-cashBefore,holdingBefore,holdingAfter,time:'test'};
  return {ok:true,json:async()=>({paper:{...current,cash:cashAfter,holdings:{...current.holdings,[input.symbol]:holdingAfter},orders:[order,...current.orders],updatedAt:new Date().toISOString()}})};
};

const dormantLegacyWindow = {};
vm.runInNewContext(platformSource, {
  window: dormantLegacyWindow,
  document: { addEventListener: () => {}, querySelectorAll: () => [] },
  localStorage: { getItem: () => null, setItem: () => {} },
  structuredClone: value => JSON.parse(JSON.stringify(value)),
  clearTimeout: () => {},
  setTimeout: () => 1,
  fetch: async () => ({ ok: true }),
  console,
  Date,
  Number,
  String,
  Object,
  JSON
}, { filename: 'platform-application.js' });
assert.equal(dormantLegacyWindow.vlPlaceOrder, undefined, 'the retired simulator must not register an old order handler');
assert.equal(dormantLegacyWindow.renderSimulator, undefined, 'the retired simulator must not own the active route');
assert.match(dashboardSource, /function renderLegacyLessonSimulator\(\)/, 'the page fallback may not claim the simulator route');
assert.match(bundleSource, /Retired pre-v5 simulator/, 'the generated bundle must carry the inert legacy guard');
assert.match(platformSource, /paperAccepted===false&&result\.user\?\.paper\)replacePaper\(result\.user\.paper\)/, 'a rejected stale device state must reconcile from the server record');
assert.match(ledgerSource, /paperAccepted===false&&result\.user\?\.paper\)window\.vlApp\?\.replacePaper\?\.\(result\.user\.paper\)/, 'the ledger outbox must not resend a rejected stale paper state');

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
  alert: () => {},
  localStorage,
  fetch,
  AbortController,
  clearTimeout: () => {},
  setTimeout: () => 1
}, { filename: 'trading-desk-v5.js' });

assert.equal(await window.vltOrder(), true, 'a valid Explorer buy should fill');
const afterBuy = state.paper.cash;
assert(afterBuy < 50000, 'a buy must reduce virtual cash');
assert.equal(state.paper.holdings.BTC, 0.1, 'a buy must increase the Bitcoin holding');
assert(state.paper.orders[0].cashChange < 0, 'a buy receipt must show a negative cash movement');

window.vltSide('sell');
amountInput.value = '0.1';
assert.equal(await window.vltOrder(), true, 'a held Explorer position should be sellable');
const afterSell = state.paper.cash;
assert(afterSell > afterBuy, 'a sell must credit virtual cash rather than reduce it');
assert.equal(state.paper.holdings.BTC, 0, 'a sell must reduce the Bitcoin holding');
assert(state.paper.orders[0].cashChange > 0, 'a sell receipt must show a positive cash movement');
assert.equal(state.paper.orders.length, 2, 'each fill must create a separate receipt');
assert.equal((contentArea.innerHTML.match(/vlt-big-chart/g) || []).length, 0, 'the offline fixture must not invent a candlestick chart when it has no OHLC provider response');
assert.equal((contentArea.innerHTML.match(/vlt-chart-unavailable/g) || []).length, 1, 'the simulator must show an honest chart-data state before live candles arrive');
assert.equal((contentArea.innerHTML.match(/vlt-mini-chart/g) || []).length, 0, 'Explorer must not render a duplicate Bitcoin mini-chart');
assert.match(source, /Cash credited \(after fee\)/, 'the sell ticket must label the cash credit after its modelled fee');
assert.match(source, /cash credited.*balance/, 'the order receipt must expose the cash credit and resulting paper balance');
assert.match(source, /AVAILABLE SIMULATED CASH/, 'the prominent simulator balance must be available cash, which rises when an asset is sold');
assert.match(source, /Total practice equity/, 'the simulator must show total equity separately from spendable cash');
assert.match(source, /YOUR \$\{selected\} HOLDING/, 'the order desk must state the learner’s current holding for the selected coin');
assert.match(source, /\$\{positions\.length\} \$\{positions\.length===1\?'coin':'coins'\} held/, 'the order desk must show a concise count of every simulated coin currently held');
assert.match(source, /vlt-holding-chip/, 'each currently held simulated coin must appear in the compact holdings overview');
assert.match(source, /function refreshQuoteUi\(\)/, 'background quotes must update through a non-destructive UI patch');
assert.doesNotMatch(source, /if\(!editing\)liveRender\(\)/, 'background price updates must not rebuild the simulator workspace');
assert.match(source, /status\?\.remove\(\)/, 'the balance explanation must be removed from the rendered simulator interface');
assert.match(source, /api\/market\/candles/, 'the simulator must request live OHLC candles rather than draw an invented price line');
assert.match(source, /Live \$\{frame\} candles/, 'the simulator must identify its live candle timeframe');
assert.match(source, /Live \$\{m\.name\} \$\{frame\} candlestick chart/, 'the visible simulator chart must be an OHLC candlestick chart');

console.log(JSON.stringify({
  passed: true,
  buyCash: afterBuy,
  sellCash: afterSell,
  finalBtc: state.paper.holdings.BTC,
  receipts: state.paper.orders.length,
  legacyHandlersActive: false
}));
