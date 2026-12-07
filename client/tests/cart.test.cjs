const { productApi } = require('./commercial-runtime.cjs')
const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function loadCart() {
  const cache = new Map()
  const root = path.resolve(__dirname, '../src/features/cart')
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename).exports
    const module = { exports: {} }
    cache.set(filename, module)
    const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText
    const localRequire = (specifier) => specifier.startsWith('@/')
      ? load(path.resolve(__dirname, '../src', `${specifier.slice(2)}.ts`)) : specifier.startsWith('.')
      ? load(path.resolve(path.dirname(filename), `${specifier}.ts`)) : require(specifier)
    new Function('require', 'module', 'exports', output)(localRequire, module, module.exports)
    return module.exports
  }
  return (relative) => load(path.join(root, `${relative}.ts`))
}

const snapshot = { kind: 'PRODUCT', unitType: null, idProduct: 1, slug: 'producto', name: 'Producto', priceSale: 12.5, priceWholesale: 10, imageUrl: '/product.png', availabilityStatus: 'in_stock', stockAvailable: 5 }
const item = { ...snapshot, quantity: 2 }

test('composition mapper preserves v6 fields and excludes catalog-only fields', () => {
  const load = loadCart()
  const { toCartSnapshot: adapt } = load('../../app/compositions/catalog-cart-snapshot')
  for (const availabilityStatus of ['in_stock', 'out_of_stock', 'on_order']) {
    const input = { ...snapshot, availabilityStatus, stockAvailable: 20, saleMode: 'on_order', richContent: {} }
    assert.deepEqual(adapt(input), { ...snapshot, availabilityStatus, stockAvailable: 20 })
  }
})

test('cart domain, schemas, persistence and real Zustand actions', async (t) => {
  const load = loadCart()
  const { calculateCartLineTotal, calculateCartTotal, calculateCartItemCount, isCartItemInStock, isCartItemQuantityValid, isCartReadyForInquiry, canIncrementCartItem } = load('domain/cart')
  const { cartItemSchema } = load('schemas/cart.schemas')
  const { parsePersistedCart } = load('store/cart.storage')
  await t.test('derived amounts and empty cart', () => {
    assert.equal(calculateCartLineTotal(item), 25)
    assert.equal(calculateCartTotal([item, { ...item, idProduct: 2, quantity: 3, priceSale: 10 }]), 55)
    assert.equal(calculateCartItemCount([item, { ...item, idProduct: 2, quantity: 3 }]), 5)
    assert.equal(calculateCartTotal([]), 0)
    assert.equal(calculateCartItemCount([]), 0)
  })
  await t.test('safe positive quantities, IDs, names and finite prices', () => {
    for (const quantity of [0, -1, 1.2, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      assert.equal(cartItemSchema.safeParse({ ...item, quantity }).success, false)
    }
    assert.equal(cartItemSchema.safeParse({ ...item, quantity: Number.MAX_SAFE_INTEGER }).success, true)
    for (const invalid of [{ idProduct: 0 }, { idProduct: Number.MAX_SAFE_INTEGER + 1 }, { name: '  ' }, { priceSale: Infinity }, { priceSale: NaN }, { imageUrl: 3 }, { availabilityStatus: 'other' }, { stockAvailable: -1 }, { stockAvailable: 1.5 }]) {
      assert.equal(cartItemSchema.safeParse({ ...item, ...invalid }).success, false)
    }
    assert.equal(cartItemSchema.safeParse({ ...item, imageUrl: null }).success, true)
    assert.equal(cartItemSchema.safeParse({ ...item, availabilityStatus: 'out_of_stock', stockAvailable: 0 }).success, true)
    for (const slug of ['', ' Upper ', 'a--b', '-a', 'a-', '../a', 'a'.repeat(181)]) {
      assert.equal(cartItemSchema.safeParse({ ...item, slug }).success, false)
    }
    for (const availabilityStatus of ['in_stock', 'out_of_stock', 'on_order']) {
      const parsed = cartItemSchema.parse({ ...item, availabilityStatus, available: true })
      assert.equal('available' in parsed, false)
    }
    const missingStatus = { ...item, available: true }; delete missingStatus.availabilityStatus
    assert.equal(cartItemSchema.safeParse(missingStatus).success, false)
  })
  await t.test('persisted data validates version and rejects corruption or duplicates', () => {
    const valid = JSON.stringify({ version: 4, state: { items: [{ ...item, name: ' Producto ', gallery: [] }], total: 999 } })
    assert.deepEqual(parsePersistedCart(valid), { items: [{ ...item, pendingVerification: true }] })
    for (const raw of [null, '', '{broken', 'null', '[]', JSON.stringify({ version: 1, state: { items: [item] } }), JSON.stringify({ version: 2, state: { items: [item] } }), JSON.stringify({ version: 7, state: { items: [item] } }), JSON.stringify({ version: 4, state: { items: [{ ...item, quantity: 0 }] } })]) {
      assert.deepEqual(parsePersistedCart(raw), { items: [] })
    }
    const inconsistent = { ...item, stockAvailable: 0, availabilityStatus: 'out_of_stock' }
    assert.deepEqual(parsePersistedCart(JSON.stringify({ version: 4, state: { items: [{ ...inconsistent, pendingVerification: true }] } })), { items: [{ ...inconsistent, pendingVerification: true }] })
    assert.equal(parsePersistedCart(JSON.stringify({ version: 4, state: { items: [item, { ...item, idProduct: 2 }] } })).items.length, 1)
  })
  await t.test('availability, quantity and readiness distinguish stock changes', () => {
    assert.equal(isCartItemInStock(item), true)
    assert.equal(isCartItemQuantityValid(item), true)
    assert.equal(isCartReadyForInquiry([item]), true)
    assert.equal(isCartReadyForInquiry([]), false)
    for (const unavailable of [{ ...item, stockAvailable: 0 }, { ...item, availabilityStatus: 'out_of_stock' }, { ...item, availabilityStatus: 'on_order', stockAvailable: 20 }]) {
      assert.equal(isCartItemInStock(unavailable), false)
      assert.equal(isCartReadyForInquiry([item, unavailable]), false)
      assert.equal(canIncrementCartItem(unavailable), false)
    }
    const excess = { ...item, quantity: 4, stockAvailable: 2 }
    assert.equal(isCartItemQuantityValid(excess), false)
    assert.equal(isCartReadyForInquiry([excess]), false)
    assert.equal(canIncrementCartItem(excess), false)
    assert.equal(canIncrementCartItem({ ...item, quantity: 5 }), false)
  })

  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const values = new Map()
  let writes = 0
  const memoryStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { writes++; values.set(key, value) },
    removeItem: (key) => values.delete(key),
  }
  Object.defineProperty(globalThis, 'localStorage', { value: memoryStorage, configurable: true })
  try {
    await t.test('add refreshes all snapshot fields and refresh rehydrates image', () => {
      const store = loadCart()('store/cart.store').useCartStore
      store.getState().addItem(snapshot)
      assert.equal(store.getState().items[0].quantity, 1)
      const updated = { ...snapshot, slug: 'producto-actualizado', name: 'Nuevo nombre', priceSale: 20, imageUrl: '/updated.png', stockAvailable: 3 }
      store.getState().addItem(updated)
      assert.deepEqual(store.getState().items, [{ ...updated, quantity: 2 }])
      store.getState().incrementItem(1)
      assert.equal(store.getState().items[0].quantity, 3)
      const saved = JSON.parse(values.get('catalogo-web-cart'))
      assert.equal(saved.version, 6)
      assert.deepEqual(Object.keys(saved.state), ['items'])
      assert.equal(saved.state.items[0].imageUrl, '/updated.png')
      const refreshed = loadCart()('store/cart.store').useCartStore
      assert.deepEqual(refreshed.getState().items, store.getState().items.map(item => ({ ...item, pendingVerification: true })))
      refreshed.getState().decrementItem(1)
      refreshed.getState().decrementItem(1)
      refreshed.getState().decrementItem(1)
      assert.equal(refreshed.getState().items[0].quantity, 1)
      refreshed.getState().addItem({ ...snapshot, idProduct: 2, slug: 'producto-2' })
      refreshed.getState().removeItem(1)
      assert.equal(refreshed.getState().items[0].idProduct, 2)
      refreshed.getState().clearCart()
      assert.deepEqual(loadCart()('store/cart.store').useCartStore.getState().items, [])
    })
    await t.test('stock caps additions and increments, including one remaining unit', () => {
      values.clear()
      const store = loadCart()('store/cart.store').useCartStore
      store.getState().addItem({ ...snapshot, stockAvailable: 1 })
      store.getState().incrementItem(1)
      store.getState().addItem({ ...snapshot, stockAvailable: 1, name: 'Actualizado' })
      assert.equal(store.getState().items[0].quantity, 1)
      assert.equal(store.getState().items[0].name, 'Actualizado')
      store.getState().addItem(snapshot)
      for (let index = 0; index < 10; index++) store.getState().incrementItem(1)
      store.getState().addItem(snapshot)
      assert.equal(store.getState().items[0].quantity, 5)
      store.getState().addItem({ ...snapshot, idProduct: 0 })
      assert.equal(store.getState().items.length, 1)
      values.set('catalogo-web-cart', '{broken')
      assert.deepEqual(loadCart()('store/cart.store').useCartStore.getState().items, [])
    })
    await t.test('add and increment respect each public total returned by Cajora', () => {
      for (const stockAvailable of [2, 4, 5, 7]) {
        values.clear()
        const store = loadCart()('store/cart.store').useCartStore
        const product = { ...snapshot, stockAvailable }
        for (let i = 0; i < stockAvailable + 1; i++) store.getState().addItem(product)
        store.getState().incrementItem(product.idProduct)
        assert.deepEqual(store.getState().items, [{ ...product, quantity: stockAvailable }])
      }
    })
    await t.test('a persisted cart reconciles unchanged, lower and higher public totals from detail', async () => {
      values.set('catalogo-web-cart', JSON.stringify({
        version: 4,
        state: { items: [{ ...snapshot, quantity: 5 }] },
      }))
      const load = loadCart()
      const store = load('store/cart.store').useCartStore
      const { revalidateCartSources } = load('../../app/compositions/cart-catalog-revalidation')
      const revalidateCartProducts = (targets, product, signal) => revalidateCartSources(targets, productApi(product), signal)

      async function refresh(stockAvailable) {
        const result = await revalidateCartProducts(store.getState().items, async (slug) => {
          assert.equal(slug, snapshot.slug)
          return { ...snapshot, stockAvailable }
        }, new AbortController().signal)
        assert.deepEqual(result.failedKeys, [])
        assert.equal(result.snapshots.length, 1)
        store.getState().reconcileItem(result.snapshots[0])
      }

      const writesBefore = writes
      await refresh(5)
      assert.equal(writes, writesBefore)
      assert.equal(store.getState().items[0].quantity, 5)
      assert.equal(isCartReadyForInquiry(store.getState().items), true)

      await refresh(3)
      assert.deepEqual(store.getState().items, [{ ...snapshot, stockAvailable: 3, quantity: 5 }])
      assert.equal(isCartReadyForInquiry(store.getState().items), false)
      store.getState().decrementItem(1)
      store.getState().decrementItem(1)
      store.getState().decrementItem(1)
      assert.equal(store.getState().items[0].quantity, 2)
      assert.equal(isCartReadyForInquiry(store.getState().items), true)

      await refresh(7)
      assert.deepEqual(store.getState().items, [{ ...snapshot, stockAvailable: 7, quantity: 2 }])
      for (let i = 0; i < 6; i++) store.getState().incrementItem(1)
      assert.equal(store.getState().items[0].quantity, 7)
      assert.equal(isCartReadyForInquiry(store.getState().items), true)
    })
    await t.test('unavailable products and stock zero cannot be added', () => {
      values.clear()
      const store = loadCart()('store/cart.store').useCartStore
      store.getState().addItem({ ...snapshot, stockAvailable: 0 })
      store.getState().addItem({ ...snapshot, availabilityStatus: 'out_of_stock' })
      store.getState().addItem({ ...snapshot, availabilityStatus: 'on_order', stockAvailable: 20 })
      assert.deepEqual(store.getState().items, [])
    })
    await t.test('mutations preserve unique slugs as well as IDs', () => {
      values.clear()
      const store = loadCart()('store/cart.store').useCartStore
      store.getState().addItem(snapshot)
      store.getState().addItem({ ...snapshot, idProduct: 2 })
      assert.equal(store.getState().items.length, 1)
      store.getState().addItem({ ...snapshot, idProduct: 2, slug: 'producto-2' })
      store.getState().reconcileItem({ ...snapshot, slug: 'producto-2', priceSale: 999 })
      assert.equal(store.getState().items[0].slug, snapshot.slug)
      assert.equal(store.getState().items[0].priceSale, snapshot.priceSale)
    })
    await t.test('reconcile updates snapshots without quantity changes or identical writes', () => {
      values.clear()
      const store = loadCart()('store/cart.store').useCartStore
      store.getState().reconcileItem(snapshot)
      assert.deepEqual(store.getState().items, [])
      store.getState().addItem(snapshot)
      store.getState().incrementItem(1)
      store.getState().incrementItem(1)
      store.getState().incrementItem(1)
      const changed = { ...snapshot, slug: 'producto-nuevo', name: 'Actualizado', priceSale: 20, imageUrl: null, stockAvailable: 2 }
      store.getState().reconcileItem(changed)
      assert.deepEqual(store.getState().items, [{ ...changed, quantity: 4 }])
      const before = writes
      store.getState().reconcileItem(changed)
      assert.equal(writes, before)
      store.getState().reconcileItem({ ...changed, priceWholesale: 8 })
      assert.equal(store.getState().items[0].priceWholesale, 8)
      assert.equal(store.getState().items[0].quantity, 4)
      store.getState().incrementItem(1)
      assert.equal(store.getState().items[0].quantity, 4)
      assert.equal(isCartReadyForInquiry(store.getState().items), false)
      store.getState().decrementItem(1)
      store.getState().decrementItem(1)
      assert.equal(isCartReadyForInquiry(store.getState().items), true)
      store.getState().reconcileItem({ ...changed, availabilityStatus: 'out_of_stock', stockAvailable: 0, imageUrl: '/new.png' })
      assert.equal(store.getState().items.length, 1)
      assert.equal(store.getState().items[0].quantity, 2)
      assert.equal(store.getState().items[0].availabilityStatus, 'out_of_stock')
      assert.equal(store.getState().items[0].imageUrl, '/new.png')
      store.getState().incrementItem(1)
      assert.equal(store.getState().items[0].quantity, 2)
      assert.equal(isCartReadyForInquiry(store.getState().items), false)
      store.getState().reconcileItem({ ...changed, availabilityStatus: 'on_order', stockAvailable: 20 })
      store.getState().incrementItem(1)
      store.getState().decrementItem(1)
      assert.equal(store.getState().items[0].quantity, 1)
      assert.equal(store.getState().items[0].availabilityStatus, 'on_order')
      assert.equal(isCartReadyForInquiry(store.getState().items), false)
      store.getState().removeItem(1)
      assert.deepEqual(store.getState().items, [])
    })
    await t.test('re-add with lower stock preserves excess quantity for review', () => {
      values.clear()
      const store = loadCart()('store/cart.store').useCartStore
      for (let i = 0; i < 4; i++) store.getState().addItem(snapshot)
      store.getState().addItem({ ...snapshot, stockAvailable: 2 })
      assert.equal(store.getState().items[0].quantity, 4)
      assert.equal(isCartReadyForInquiry(store.getState().items), false)
    })
    await t.test('legacy v1 clears safely instead of inventing availability', () => {
      values.set('catalogo-web-cart', JSON.stringify({ version: 1, state: { items: [{ idProduct: 1, name: 'Viejo', priceSale: 10, quantity: 2 }] } }))
      assert.deepEqual(loadCart()('store/cart.store').useCartStore.getState().items, [])
    })
    await t.test('full storage leaves hydrated cart and in-memory actions usable', () => {
      values.set('catalogo-web-cart', JSON.stringify({ version: 4, state: { items: [item] } }))
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: { ...memoryStorage, setItem() { throw new Error('QuotaExceededError') } },
      })
      const store = loadCart()('store/cart.store').useCartStore
      assert.equal(store.getState().items[0].quantity, 2)
      assert.doesNotThrow(() => store.getState().incrementItem(1))
      assert.equal(store.getState().items[0].quantity, 3)
      assert.doesNotThrow(() => store.getState().clearCart())
      assert.deepEqual(store.getState().items, [])
    })
    await t.test('legacy v3 hydration migrates and the next action persists only v6 snapshots', () => {
      Object.defineProperty(globalThis, 'localStorage', { value: memoryStorage, configurable: true })
      values.clear()
      const { priceSale, priceWholesale, ...rest } = item
      values.set('catalogo-web-cart', JSON.stringify({ version: 3, state: { items: [{ ...rest, price: priceSale }] } }))
      const store = loadCart()('store/cart.store').useCartStore
      assert.equal(store.getState().items[0].priceSale, priceSale)
      assert.equal(store.getState().items[0].priceWholesale, null)
      assert.equal(store.getState().items[0].quantity, 2)
      store.getState().incrementItem(1)
      const saved = JSON.parse(values.get('catalogo-web-cart'))
      assert.equal(saved.version, 6)
      assert.deepEqual(Object.keys(saved.state), ['items'])
      assert.deepEqual(Object.keys(saved.state.items[0]).sort(), ['kind','idProduct','slug','name','priceSale','priceWholesale','imageUrl','availabilityStatus','stockAvailable','quantity','unitType'].sort())
    })
    await t.test('unavailable storage leaves in-memory actions usable', () => {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('denied') } })
      const store = loadCart()('store/cart.store').useCartStore
      assert.doesNotThrow(() => store.getState().addItem(snapshot))
      assert.equal(store.getState().items.length, 1)
      assert.doesNotThrow(() => store.getState().clearCart())
    })
  } finally {
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage)
    else delete globalThis.localStorage
  }
})


test('revalidation is concurrent, preserves identity, reports partial failures and ignores aborted results', async () => {
  const load = loadCart()
  const { revalidateCartSources, getCartVerificationKey: key } = load('../../app/compositions/cart-catalog-revalidation')
  const verify = (targets, product, signal) => revalidateCartSources(targets, productApi(product), signal)
  const targets = [{idProduct: 1, slug: 'producto'}, {idProduct: 2, slug: 'producto-2'}, {idProduct: 3, slug: 'producto-3'}]
  assert.equal(key(targets), key([...targets].reverse().map(target => ({...target, quantity: 99, priceSale: 300}))))
  assert.notEqual(key(targets), key(targets.slice(1)))
  const calls = []; const resolvers = []
  const controller = new AbortController()
  const pending = verify(targets, (slug, signal) => {
    calls.push(slug); assert.equal(signal, controller.signal)
    return new Promise(resolve => resolvers.push(resolve))
  }, controller.signal)
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(calls, targets.map(target => target.slug))
  resolvers.forEach((resolve, i) => resolve({...snapshot, ...targets[i], priceSale: 12000, priceWholesale: 9000, availabilityStatus: ['in_stock','out_of_stock','on_order'][i], stockAvailable: 20}))
  const result = await pending
  assert.deepEqual(result.failedKeys, [])
  assert.equal(result.snapshots[0].priceSale, 12000)
  assert.equal(result.snapshots[0].priceWholesale, 9000)
  assert.equal(result.snapshots[1].availabilityStatus, 'out_of_stock')
  assert.equal(result.snapshots[2].availabilityStatus, 'on_order')
  const partial = await verify(targets, async slug => {
    if (slug === 'producto-2') throw new Error('404 or network')
    return {...snapshot, ...targets.find(target => target.slug === slug), priceSale: 12000}
  }, new AbortController().signal)
  assert.deepEqual(partial.failedKeys, ['PRODUCT:2'])
  assert.deepEqual(partial.snapshots.map(item => item.idProduct), [1,3])
  for (const mismatch of [{ idProduct: 999 }, { slug: 'otro-producto' }, { name: '  ' }]) {
    const result = await verify([targets[0]], async () => ({...snapshot, ...mismatch}), new AbortController().signal)
    assert.deepEqual(result.snapshots, []); assert.deepEqual(result.failedKeys, ['PRODUCT:1'])
  }
  let resolveLate
  const cancelled = new AbortController()
  const late = verify([targets[0]], () => new Promise(resolve => { resolveLate = resolve }), cancelled.signal)
  await new Promise(resolve => setImmediate(resolve))
  cancelled.abort(); resolveLate(snapshot)
  assert.equal(await late, undefined)
  assert.equal(await verify(targets, () => { throw new Error('must not fetch') }, cancelled.signal), undefined)
  const retried = await verify(targets, async slug => ({ ...snapshot, ...targets.find(target => target.slug === slug) }), new AbortController().signal)
  assert.deepEqual(retried.failedKeys, [])
})

test('cart availability copy follows commercial status, preserving order and stock gates', () => {
  const { getCartAvailabilityLabel: label, isCartItemInStock } = loadCart()('domain/cart')
  for (const [status,expected] of [['in_stock','Disponible'],['out_of_stock','Agotado'],['on_order','Por encargo']]) assert.equal(label(status),expected)
  for (const stockAvailable of [0,20]) {
    assert.equal(isCartItemInStock({...snapshot,availabilityStatus:'on_order',stockAvailable}),false)
    assert.equal(isCartItemInStock({...snapshot,availabilityStatus:'out_of_stock',stockAvailable}),false)
  }
})
