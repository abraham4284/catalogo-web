const test = require('node:test'), assert = require('node:assert/strict')
const { runtime } = require('./commercial-runtime.cjs')
const run = (name, fn) => test(name, async () => { const r = runtime(); try { await fn(r) } finally { r.dispose() } })
const item = (r, p, quantity = 1) => ({ ...r.mapper.toCartSnapshot(p), quantity })
const combo = (r, b, quantity = 1) => ({ ...r.mapper.toBundleCartSnapshot(b), quantity })
const quote = (r, rows, products, policy = r.policy) => r.pricing(rows, policy, { products: Object.fromEntries(products.map(p => [p.idProduct, r.mapper.toCartSnapshot(p)])), verified: true })
async function reconcile(r, api) { const s = r.store.getState(); const result = await r.verify(s.items, api, new AbortController().signal); r.store.getState().applyVerification(s.commerceRevision, result); return result }

run('v6 namespaces PRODUCT/BUNDLE IDs; counters count commercial units, not expanded charges', async r => {
  const p = r.product(), b = r.bundle()
  r.store.getState().addItem(r.mapper.toCartSnapshot(p)); r.store.getState().addItem(r.mapper.toBundleCartSnapshot(b))
  assert.equal(r.store.getState().items.length, 2)
  const api = r.api([p], [b]); await reconcile(r, api)
  const q = quote(r, r.store.getState().items, [p]); assert.equal(q.lines.length, 2); assert.deepEqual(q.demand, [{ idProduct: 1, quantity: 4 }]); assert.equal(q.effectiveSubtotal, 35)
  r.store.getState().removeItem('PRODUCT:1'); assert.equal(r.store.getState().items[0].kind, 'BUNDLE')
  r.store.getState().incrementItem('BUNDLE:1'); assert.equal(r.store.getState().items[0].quantity, 2)
})
run('one combo containing 3 UNIT qualifies QUANTITY using its opaque DTO price', r => {
  const p = r.product(), b = r.bundle(); const q = quote(r, [combo(r, b)], [p])
  assert.equal(q.effectivePricingType, 'WHOLESALE'); assert.equal(q.wholesaleCandidateQuantity, 3)
  assert.equal(q.lines[0].unitPrice, 25); assert.equal(q.effectiveSubtotal, 25); assert.equal(q.totalSavings, 5); assert(q.canQuote)
})
run('shared components aggregate once per physical demand, including standalone units and multiple combos', r => {
  const p = r.product(), b = r.bundle(1, [{ ...p, quantity: 1 }]), second = r.bundle(2, [{ ...p, quantity: 2 }])
  const q = quote(r, [item(r, p, 2), combo(r, b), combo(r, second)], [p])
  assert.deepEqual(q.demand, [{ idProduct: 1, quantity: 5 }]); assert.equal(q.wholesaleCandidateAmount, 50); assert.equal(q.effectiveSubtotal, 70)
  const removed = quote(r, [item(r, p, 2)], [p]); assert.equal(removed.effectivePricingType, 'RETAIL')
})
run('AMOUNT qualification uses aggregated physical wholesale masters, not bundle prices, savings or product offers', r => {
  const p = r.product(1, { priceSale: 100, priceWholesale: 50, promotions: { retail: null, wholesale: { idPromotion: 1, originalPrice: 50, effectivePrice: 1, discountPercentage: 98, startsAt: null, endsAt: null, showCountdown: false } } })
  const b = r.bundle(1, [{ ...p, quantity: 3 }], { prices: { retail: { eligible: true, effectivePrice: 4, savings: 200, reason: null }, wholesale: { eligible: true, effectivePrice: 2, savings: 300, reason: null } } })
  for (const [minimum, tier] of [[149.99, 'WHOLESALE'], [150, 'WHOLESALE'], [150.01, 'RETAIL']]) {
    const q = quote(r, [combo(r, b)], [p], { wholesaleEnabled: true, wholesaleQualificationType: 'AMOUNT', wholesaleMinimumAmount: minimum, wholesaleMinimumQuantity: 999 })
    assert.equal(q.wholesaleCandidateAmount, 150); assert.equal(q.effectivePricingType, tier); assert.equal(q.effectiveSubtotal, tier === 'WHOLESALE' ? 2 : 4)
  }
})
run('AUTO_WHOLESALE remains provisional without retail; no partial total and no qualification when masters are missing', r => {
  const p = r.product(), b = r.bundle(1, [{ ...p, quantity: 1 }], { mode: 'AUTO_WHOLESALE', prices: { retail: { eligible: false, effectivePrice: null, savings: null, reason: 'WHOLESALE_REQUIRED' }, wholesale: { eligible: true, effectivePrice: 25, savings: null, reason: 'CUSTOMER_QUALIFICATION_REQUIRED' } } })
  for (const policy of [r.policy, { ...r.policy, wholesaleEnabled: false }]) {
    const q = quote(r, [combo(r, b)], [p], policy); assert.equal(q.effectiveSubtotal, null); assert.equal(q.canQuote, false)
  }
  const full = quote(r, [combo(r, b), item(r, p, 2)], [p]); assert.equal(full.effectivePricingType, 'WHOLESALE'); assert(full.canQuote)
  const missing = quote(r, [combo(r, b), item(r, p, 2)], [{ ...p, priceWholesale: null }]); assert.equal(missing.effectivePricingType, 'RETAIL'); assert.equal(missing.effectiveSubtotal, null)
})
run('promotions are applied once for the selected tier; retail below wholesale does not switch tiers', r => {
  const offer = (originalPrice, effectivePrice, idPromotion) => ({ idPromotion, originalPrice, effectivePrice, discountPercentage: 50, startsAt: null, endsAt: null, showCountdown: false })
  for (const promotions of [{ retail: offer(20, 5, 1), wholesale: null }, { retail: null, wholesale: offer(10, 8, 2) }, { retail: offer(20, 5, 1), wholesale: offer(10, 8, 2) }]) {
    const p = r.product(1, { promotions })
    const retail = quote(r, [item(r, p)], [p]), wholesale = quote(r, [item(r, p, 3)], [p])
    assert.equal(retail.effectiveSubtotal, promotions.retail ? 5 : 20)
    assert.equal(wholesale.effectiveSubtotal, promotions.wholesale ? 24 : 30)
    assert.equal(wholesale.effectivePricingType, 'WHOLESALE')
    if (promotions.retail) assert(wholesale.warnings.some(w => w.includes('menor')))
  }
})
run('expiry is exclusive and cannot silently fall back to a master price after an unverified offer', r => {
  const p = r.product(1, { asOf: '2026-12-07T12:00:00.000Z', nextPriceChangeAt: '2026-12-07T12:00:01.000Z', promotions: { retail: { idPromotion: 1, originalPrice: 20, effectivePrice: 15, discountPercentage: 25, startsAt: null, endsAt: '2026-12-07T12:00:01.000Z', showCountdown: true }, wholesale: null } })
  r.clock.receiveCommercialData(p, performance.now() - 1001)
  const q = quote(r, [item(r, p)], [p]); assert.equal(q.effectiveSubtotal, null); assert.equal(q.canQuote, false)
})
run('all bundle modes use backend tier prices, with warnings and null/noneligible tiers never converted to zero', r => {
  const p = r.product()
  for (const mode of ['FIXED_PRICE', 'AUTO_RETAIL', 'AUTO_WHOLESALE']) {
    const b = r.bundle(1, undefined, { mode }); b.prices.wholesale.warnings = ['AUTO_RETAIL_ABOVE_WHOLESALE']
    const q = quote(r, [combo(r, b, 2)], [p]); assert.equal(q.effectiveSubtotal, 50); assert(q.warnings.some(w => w.includes('superar')))
    b.prices.wholesale.effectivePrice = null
    assert.equal(quote(r, [combo(r, b, 2)], [p]).effectivePricingType, 'RETAIL')
  }
})
run('combined stock, on_order, unknown units and UNIT to KG changes close the checkout', r => {
  const p = r.product(1, { stockAvailable: 3 }), b = r.bundle()
  assert.equal(quote(r, [combo(r, b), item(r, p)], [p]).canQuote, false)
  for (const patch of [{ availabilityStatus: 'on_order' }, { unitType: null }, { unitType: 'KG' }]) assert.equal(quote(r, [combo(r, b)], [{ ...p, ...patch }]).canQuote, false)
  const kg = r.product(2, { unitType: 'KG' })
  assert.equal(quote(r, [item(r, p, 2), item(r, kg)], [p, kg]).effectivePricingType, 'RETAIL')
  assert.equal(quote(r, [combo(r, { ...b, stockAvailable: 0 })], [p]).canQuote, false)
})
run('Decimal rounds each commercial line half up and rejects limits/invalid quantities without NaN or partial totals', r => {
  const p = r.product(1, { priceSale: 0.335, priceWholesale: 0.335 })
  assert.equal(quote(r, [item(r, p, 3)], [p]).effectiveSubtotal, 1.01)
  const expensive = r.product(2, { priceSale: 9000000000001, priceWholesale: null })
  const q = quote(r, [item(r, p), item(r, expensive)], [p, expensive]); assert.equal(q.effectiveSubtotal, null); assert.equal(q.canQuote, false)
  for (const quantity of [0, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) { const q = quote(r, [item(r, p, quantity)], [p]); assert.equal(q.canQuote, false); assert(!JSON.stringify(q).includes('NaN')) }
})
run('v3/v4/v5 migrate to v6 PRODUCT; stored offers and bundle prices are not trusted after hydration', async r => {
  const parse = r.load('features/cart/store/cart.storage').parsePersistedCart, p = item(r, r.product(), 2)
  for (const version of [3, 4, 5, 6]) {
    const legacy = version === 3 ? { ...p, price: p.priceSale } : p
    const parsed = parse(JSON.stringify({ version, state: { items: [legacy] } }))
    assert.equal(parsed.items[0].quantity, 2); assert.equal(parsed.items[0].kind, 'PRODUCT'); assert.equal(parsed.items[0].unitType, version >= 5 ? 'UNIT' : null); assert.equal(parsed.items[0].pendingVerification, true); assert.equal(parsed.items[0].commercial, undefined)
    assert.equal(r.pricing(parsed.items, r.policy, { products: {}, verified: false }).canQuote, false)
  }
  r.store.getState().addItem(r.mapper.toBundleCartSnapshot(r.bundle()))
  const raw = r.values.get('catalogo-web-cart'), saved = JSON.parse(raw)
  assert.equal(saved.version, 6); assert.equal(saved.state.items[0].prices.wholesale.effectivePrice, null); assert(!raw.includes('asOf')); assert(!raw.includes('pricingType'))
  r.store.persist.rehydrate(); assert.equal(r.store.getState().verification.status, 'loading')
})
run('enrichment requests only distinct selected products, bounded concurrency, and quantity changes reuse sources', async r => {
  const products = Array.from({ length: 9 }, (_, i) => r.product(i + 1)), b = r.bundle(1, products.map(p => ({ ...p, quantity: 1 })))
  r.store.getState().addItem(r.mapper.toCartSnapshot(products[0])); r.store.getState().addItem(r.mapper.toBundleCartSnapshot(b))
  const api = r.api(products, [b]); await reconcile(r, api)
  assert.equal(api.calls.filter(c => c.startsWith('PRODUCT:')).length, 9); assert(api.maximum <= 4)
  const before = api.calls.length, revision = r.store.getState().commerceRevision
  r.store.getState().incrementItem('BUNDLE:1'); assert.equal(r.store.getState().commerceRevision, revision)
  assert.equal(api.calls.length, before); assert.equal(quote(r, r.store.getState().items, products).wholesaleCandidateQuantity, 19)
})
run('partial component/404/503 failure retains selection and identifies affected lines; retry can recover', async r => {
  const p = r.product(), other = r.product(2), b = r.bundle(1, [{ ...other, quantity: 3 }])
  r.store.getState().addItem(r.mapper.toCartSnapshot(p)); r.store.getState().addItem(r.mapper.toBundleCartSnapshot(b))
  const api = r.api([p, other], [b]); api.failedProducts.add(other.slug)
  let result = await reconcile(r, api); assert.deepEqual(result.failedKeys, ['BUNDLE:1']); assert.equal(r.store.getState().items.length, 2)
  api.failedProducts.clear(); result = await reconcile(r, api); assert.deepEqual(result.failedKeys, [])
  api.failedBundles.add(b.slug); result = await reconcile(r, api); assert(result.failedKeys.includes('BUNDLE:1')); assert.equal(r.store.getState().items.length, 2)
})
run('stale responses cannot replace changed selection, while an in-flight quantity edit is preserved', async r => {
  const p = r.product(); r.store.getState().addItem(r.mapper.toCartSnapshot(p))
  const revision = r.store.getState().commerceRevision, sources = await r.verify(r.store.getState().items, r.api([p], []), new AbortController().signal)
  r.store.getState().incrementItem('PRODUCT:1'); r.store.getState().applyVerification(revision, sources); assert.equal(r.store.getState().items[0].quantity, 2)
  r.store.getState().removeItem('PRODUCT:1'); r.store.getState().applyVerification(revision, sources); assert.equal(r.store.getState().items.length, 0)
})
run('verified WhatsApp uses coordinated sources without extra GET or component charges', async r => {
  const p = r.product(), b = r.bundle(); r.store.getState().addItem(r.mapper.toCartSnapshot(p)); r.store.getState().addItem(r.mapper.toBundleCartSnapshot(b))
  const api = r.api([p], [b]); await reconcile(r, api)
  const before = api.calls.length, result = await r.load('app/compositions/prepare-cart-whatsapp').prepareCartWhatsApp({ delivery: 'Retiro en el local' })
  assert(result.href); assert.equal(api.calls.length, before); const message = new URL(result.href).searchParams.get('text')
  assert(message.includes('1 × Combo 1')); assert(message.includes('1 × Producto 1')); assert(!message.includes('3 × Producto 1')); assert(message.includes('35,00')); assert(!/estimada|Cajora|no reserva|Incluye/.test(message))
  assert(!/idProduct|idBundle|deposit|cost|Purchase|cumple el mínimo/.test(message)); assert.equal(result.isCurrent(), true)
  r.store.setState({ verifiedPolicy: { ...r.policy, wholesaleEnabled: false } }); assert.equal(result.isCurrent(), false)
  r.store.setState({ verifiedPolicy: r.policy }); r.store.getState().incrementItem('PRODUCT:1'); assert.equal(result.isCurrent(), false)
})
run('changed price/composition/policy before WhatsApp requires review that persists across retries', async r => {
  const p = r.product(), b = r.bundle(); r.store.getState().addItem(r.mapper.toBundleCartSnapshot(b))
  const api = r.api([p], [b]); await reconcile(r, api); p.priceWholesale = 15; r.store.getState().retry(); await reconcile(r, api)
  let result = await r.load('app/compositions/prepare-cart-whatsapp').prepareCartWhatsApp({ delivery: 'Retiro en el local' })
  assert.equal(result.href, undefined); assert(r.store.getState().verification.reviewRequired)
  r.store.getState().retry(); await reconcile(r, api); assert(r.store.getState().verification.reviewRequired)
  r.store.getState().acknowledgeChanges(); result = await r.load('app/compositions/prepare-cart-whatsapp').prepareCartWhatsApp({ delivery: 'Retiro en el local' }); assert(result.href)
})
run('quantity edit revokes a prepared message synchronously before any navigation', async r => {
  const p = r.product(); r.store.getState().addItem(r.mapper.toCartSnapshot(p)); const api = r.api([p], []); await reconcile(r, api)
  const pending = r.load('app/compositions/prepare-cart-whatsapp').prepareCartWhatsApp({ delivery: 'Retiro en el local' })
  const result = await pending; assert(result.href); r.store.getState().incrementItem('PRODUCT:1'); assert.equal(result.isCurrent(), false); assert.equal(r.load('app/compositions/prepare-cart-whatsapp').prepareCartWhatsApp({ delivery: 'Retiro en el local' }).href, undefined)
})

run('rehydration keeps references stable for storage echoes but revokes commercial trust in memory', r => {
  const p = r.product(); r.store.getState().addItem(r.mapper.toCartSnapshot(p))
  const raw = r.values.get('catalogo-web-cart'); r.store.persist.rehydrate()
  const state = r.store.getState(), persisted = r.load('features/cart/store/cart.storage')
  assert.equal(state.items[0].unitType, 'UNIT'); assert.equal(state.items[0].pendingVerification, true)
  assert.equal(persisted.hasSamePersistedCart(raw, state.items), true)
  assert(!r.values.get('catalogo-web-cart').includes('pendingVerification'))
  assert.equal(r.pricing(state.items, r.policy).effectivePricingType, 'RETAIL'); assert.equal(r.pricing(state.items, r.policy).effectiveSubtotal, null)
})
run('partial corrupt snapshots retain identifiable lines pending verification without inventing prices', r => {
  const p = item(r, r.product()), b = combo(r, r.bundle())
  const raw = JSON.stringify({ version: 6, state: { items: [p, { ...p, idProduct: 2, slug: 'producto-2', priceSale: -1, stockAvailable: 'invalid' }, { ...b, components: 'invalid', prices: null }] } })
  const parsed = r.load('features/cart/store/cart.storage').parsePersistedCart(raw)
  assert.equal(parsed.items.length, 3); assert.equal(parsed.items[1].priceSale, null); assert.equal(parsed.items[2].prices.retail.effectivePrice, null)
  assert(parsed.items.every(item => item.pendingVerification)); assert.equal(r.pricing(parsed.items, r.policy).canQuote, false)
  const unknown = r.load('features/cart/store/cart.storage').parsePersistedCart(JSON.stringify({version:6,state:{items:[{...p,kind:'OTHER'}]}})); assert.equal(unknown.items.length,0)
})
