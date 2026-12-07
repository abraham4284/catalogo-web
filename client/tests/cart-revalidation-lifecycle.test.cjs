const test = require('node:test'), assert = require('node:assert/strict')
const { runtime } = require('./commercial-runtime.cjs')
function harness() {
  const effects = [], cleanups = [], requests = []
  let index = 0, scheduled = []
  const overrides = {
    react: { useCallback: fn => fn, useMemo: fn => fn(), useEffect(fn, deps) { const i = index++; if (!effects[i] || deps.some((d, n) => d !== effects[i][n])) scheduled.push(() => { cleanups[i]?.(); cleanups[i] = fn() }); effects[i] = deps } },
    'shared/commercial/useCommercial': { useCommercialRefresh() {} },
    'app/compositions/cart-catalog-revalidation': { revalidateCartSources: (items, api, signal) => new Promise(resolve => requests.push({ items, signal, resolve })) },
  }
  const r = runtime(overrides), store = r.store
  overrides['features/cart'] = { useCartStore: Object.assign(selector => selector(store.getState()), { getState: store.getState }) }
  const hook = r.load('app/compositions/useCartCatalogRevalidation').useCartCatalogRevalidation
  store.getState().addItem({ ...r.mapper.toCartSnapshot(r.product()), unitType: null })
  return { r, store, requests,
    render() { index = 0; scheduled = []; const value = hook(store.getState().items); scheduled.forEach(fn => fn()); return value },
    resolve(i, failedKeys = []) { const snapshot = r.mapper.toCartSnapshot(r.product()); requests[i].resolve({ snapshots: failedKeys.length ? [] : [snapshot], products: failedKeys.length ? {} : { 1: snapshot }, policy: r.policy, failedKeys }) },
    close() { cleanups.forEach(fn => fn?.()); r.dispose() },
  }
}
const tick = () => new Promise(resolve => setImmediate(resolve))
test('verification publishes reconciled units before success, avoids duplicate requests and preserves quantity changes', async () => {
  const h = harness(); try {
    assert.equal(h.render().status, 'loading'); assert.equal(h.requests.length, 1)
    h.store.getState().incrementItem('PRODUCT:1'); h.render(); assert.equal(h.requests.length, 1)
    h.resolve(0); await tick(); assert.equal(h.render().status, 'success'); assert.equal(h.store.getState().items[0].unitType, 'UNIT'); assert.equal(h.store.getState().items[0].quantity, 2)
    assert.equal(h.requests.length, 1)
  } finally { h.close() }
})
test('external snapshot replacement blocks checkout immediately, aborts old work and ignores stale responses', async () => {
  const h = harness(); try {
    h.render(); h.store.getState().reconcileItem({ ...h.store.getState().items[0], priceSale: 30 })
    assert.equal(h.render().status, 'loading'); assert(h.requests[0].signal.aborted)
    h.resolve(0); await tick(); assert.equal(h.store.getState().items[0].priceSale, 30)
    h.resolve(1); await tick(); assert.equal(h.render().status, 'success')
    h.store.getState().removeItem('PRODUCT:1'); h.render(); assert(h.requests[1].signal.aborted)
  } finally { h.close() }
})
test('failed product validation stays blocked until explicit retry succeeds', async () => {
  const h = harness(); try {
    h.render(); h.resolve(0, ['PRODUCT:1']); await tick(); const failed = h.render(); assert.equal(failed.status, 'error'); assert.equal(h.store.getState().items.length, 1)
    failed.retry(); assert.equal(h.render().status, 'loading'); assert.equal(h.requests.length, 2)
    h.resolve(1); await tick(); assert.equal(h.render().status, 'success')
  } finally { h.close() }
})
