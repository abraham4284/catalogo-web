const assert = require('node:assert/strict'), test = require('node:test')
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript')
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server')
const root = path.resolve(__dirname, '../src'), cache = new Map()
const env = { VITE_CATALOG_API_URL: 'https://catalog.invalid/api/public', VITE_WHATSAPP_NUMBER: '5491123456789' }
let policy = { wholesaleEnabled: true }
function load(name) {
  if (name === 'features/catalog/store/business.store') return { useCatalogPricing: () => policy }
  const file = ['.ts', '.tsx'].map(ext => path.resolve(root, name + ext)).find(fs.existsSync)
  if (cache.has(file)) return cache.get(file).exports
  const module = { exports: {} }; cache.set(file, module)
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8').replace(/import\.meta\.env/g, 'runtimeEnv'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
  const req = value => value.startsWith('@/') ? load(value.slice(2)) : value.startsWith('.') ? load(path.relative(root, path.resolve(path.dirname(file), value)).replaceAll('\\', '/')) : require(value)
  new Function('require', 'module', 'exports', 'runtimeEnv', code)(req, module, module.exports, env)
  return module.exports
}
const schemas = load('features/catalog/schemas/catalog.schemas')
const bundles = load('features/catalog/schemas/bundle.schemas')
const clock = load('shared/commercial/commercial-clock')
const asOf = '2026-12-07T12:00:00.000Z', endsAt = '2026-12-07T13:00:00.000Z'
const offer = { idPromotion: 1, originalPrice: 100, effectivePrice: 80, discountPercentage: 20, startsAt: asOf, endsAt, showCountdown: true }
const product = { idProduct: 1, name: 'Producto', slug: 'producto', description: null, price: 100, priceSale: 100, priceWholesale: 90, unitType: 'UNIT', imageUrl: null, category: { idProductCategory: 1, name: 'Categoría', slug: 'categoria' }, saleMode: 'stock', availabilityStatus: 'in_stock', availabilityNote: null, stockAvailable: 5, secondaryImageUrl: null }
const tier = { eligible: true, effectivePrice: 150, savings: 10, reason: null }
const bundle = { idBundle: 1, name: 'Combo', slug: 'combo', description: null, imageUrl: null, mode: 'FIXED_PRICE', contractVersion: 2, canonicalMode: 'FIXED_PRICE', commercialSavings: null, components: [{ idProduct: 1, slug: 'producto', name: 'Producto', imageUrl: null, quantity: 2 }], stockAvailable: 0, availabilityStatus: 'out_of_stock', prices: { retail: tier, wholesale: { ...tier, reason: 'CUSTOMER_QUALIFICATION_REQUIRED', warnings: ['AUTO_RETAIL_ABOVE_WHOLESALE'] } }, startsAt: null, endsAt, showCountdown: true }

test('product legacy and invalid individual promotions keep master data intact', () => {
  assert.equal(schemas.catalogProductListItemSchema.parse(product).promotions, undefined)
  for (const patch of [{ effectivePrice: 100 }, { effectivePrice: 0 }, { originalPrice: -1 }, { endsAt: 'invalid' }, { startsAt: endsAt, endsAt: asOf }, { discountPercentage: 101 }]) {
    const result = schemas.catalogProductListItemSchema.parse({ ...product, price: 1, asOf, promotions: { retail: { ...offer, ...patch }, wholesale: null } })
    assert.equal(result.priceSale, 100); assert.equal(result.promotions.retail, null)
  }
})
test('promotion tiers are independent; lower retail never changes wholesale tier or master', () => {
  const result = schemas.catalogProductListItemSchema.parse({ ...product, asOf, promotions: { retail: offer, wholesale: { ...offer, originalPrice: 90, effectivePrice: 85, discountPercentage: 5, endsAt: null } } })
  clock.receiveCommercialData(result, 1000)
  const now = clock.commercialNow(result, 1000)
  assert.equal(clock.activePromotion(result.promotions.retail, result.priceSale, result, now).effectivePrice, 80)
  assert.equal(clock.activePromotion(result.promotions.wholesale, result.priceWholesale, result, now).effectivePrice, 85)
  assert.equal(clock.activePromotion(result.promotions.retail, 90, result, now), null)
  assert.equal(result.price, 100); assert.equal(result.priceWholesale, 90)
  const alias = schemas.catalogProductListItemSchema.parse({ ...result, price: 1 })
  clock.receiveCommercialData(alias, 1000)
  assert.equal(clock.activePromotion(alias.promotions.retail, alias.priceSale, alias, now).effectivePrice, 80)
})
test('server clock uses elapsed monotonic time, inclusive start and exclusive end', () => {
  const { promotionSchema } = load('shared/commercial/commercial.schemas')
  assert(promotionSchema.safeParse({ ...offer, startsAt: '2026-12-07T12:00:00.1Z', endsAt: '2026-12-07T12:00:00.12Z' }).success)
  const snapshot = clock.receiveCommercialData({ asOf, nextPriceChangeAt: endsAt }, 1000)
  const start = Date.parse(asOf), end = Date.parse(endsAt)
  assert.equal(clock.commercialNow(snapshot, 2000), start + 1000)
  assert.equal(clock.commercialNow(snapshot, 500), start)
  assert.equal(clock.isWithinDates(start - 1, asOf, endsAt), false)
  assert.equal(clock.isWithinDates(start, asOf, endsAt), true)
  assert.equal(clock.isWithinDates(end, asOf, endsAt), false)
  assert.equal(clock.activePromotion(offer, 100, snapshot, end), null)
  assert.equal(clock.isCommercialCurrent(snapshot, end), false)
  assert.equal(clock.commercialNow({ asOf }), undefined)
})
test('countdown never invents a deadline and formats all four time units', () => {
  const { CommercialCountdown } = load('shared/commercial/CommercialCountdown')
  const snapshot = clock.receiveCommercialData({ asOf })
  assert.equal(renderToStaticMarkup(React.createElement(CommercialCountdown, { snapshot, showCountdown: true, endsAt: null, label: 'Oferta' })), '')
  assert.equal(renderToStaticMarkup(React.createElement(CommercialCountdown, { snapshot, showCountdown: false, endsAt, label: 'Oferta' })), '')
  assert.equal(clock.countdownText(90061000), '1 días 1 h 1 min 1 s')
  assert.equal(clock.countdownText(-1), '0 días 0 h 0 min 0 s')
})
test('ProductPrices strikes only same-tier active offers and obeys wholesale visibility', () => {
  const { ProductPrices } = load('features/catalog/components/ProductPrices')
  const commercial = clock.receiveCommercialData({ asOf, promotions: { retail: offer, wholesale: { ...offer, originalPrice: 90, effectivePrice: 85, endsAt: null } } })
  const render = () => renderToStaticMarkup(React.createElement(ProductPrices, { priceSale: 100, priceWholesale: 90, commercial }))
  policy = { wholesaleEnabled: true }
  let html = render(); assert.equal((html.match(/<s>/g) || []).length, 2); assert(html.includes('Oferta minorista')); assert(html.includes('Oferta mayorista'))
  for (const [retail, wholesale, expected] of [[offer, null, 'minorista'], [null, commercial.promotions.wholesale, 'mayorista']]) {
    const oneTier = clock.receiveCommercialData({ asOf, promotions: { retail, wholesale } })
    const markup = renderToStaticMarkup(React.createElement(ProductPrices, { priceSale: 100, priceWholesale: 90, commercial: oneTier }))
    assert.equal((markup.match(/<s>/g) || []).length, 1); assert(markup.includes(`Oferta ${expected}`))
  }
  policy = { wholesaleEnabled: false }
  html = render(); assert.equal((html.match(/<s>/g) || []).length, 1); assert(!html.includes('Oferta mayorista'))
  policy = { wholesaleEnabled: true }
  html = renderToStaticMarkup(React.createElement(ProductPrices, { priceSale: 100, priceWholesale: null, commercial }))
  assert(!html.includes('Oferta mayorista')); assert(html.includes('Solo minorista'))
})
test('bundle schema accepts actual modes, page metadata and nullable ineligible tier without message', () => {
  for (const mode of ['FIXED_PRICE', 'AUTO_RETAIL', 'AUTO_WHOLESALE', 'CUSTOM_PRICES']) {
    const data = bundles.bundlesResponseSchema.parse({ items: [{ ...bundle, mode, canonicalMode: mode, prices: { retail: { eligible: false, effectivePrice: null, savings: null, reason: 'WHOLESALE_REQUIRED' }, wholesale: tier } }], asOf, nextPriceChangeAt: endsAt, wholesaleIsEstimate: true, pagination: { page: 1, limit: 100, totalRecords: 1, totalPages: 1 } })
    assert.equal(data.items[0].asOf, asOf); assert.equal(data.items[0].prices.retail.effectivePrice, null)
  }
  assert.equal(bundles.bundleDetailSchema.safeParse({ ...bundle, asOf, nextPriceChangeAt: null, wholesaleIsEstimate: true }).success, true)
  assert.equal(bundles.bundleSlugSchema.safeParse('x'.repeat(161)).success, false)
  assert.equal(bundles.bundlesQuerySchema.safeParse({ categorySlug: 'categoria' }).success, false)
  assert.equal(bundles.bundlesQuerySchema.safeParse({ limit: 101 }).success, false)
  assert.equal(bundles.bundlesQuerySchema.safeParse({ search: 'x'.repeat(151) }).success, false)
})
test('bundle UI shows only backend commercial savings, null never becomes zero and expiry fails closed', () => {
  const { BundlePrices } = load('features/catalog/components/BundleCard')
  let value = clock.receiveCommercialData(bundles.bundleDetailSchema.parse({ ...bundle, prices: { ...bundle.prices, retail: { ...tier, effectivePrice: 200 } }, commercialSavings: { amount: 50, percentage: 25 }, asOf, nextPriceChangeAt: null, wholesaleIsEstimate: true }))
  let html = renderToStaticMarkup(React.createElement(BundlePrices, { bundle: value, detail: true }))
  assert(html.includes('150')); assert(html.includes('Ahorrás')); assert(html.includes('puede superar'))
  value = clock.receiveCommercialData({ ...value, prices: { retail: { ...tier, eligible: false, effectivePrice: null }, wholesale: { ...tier, eligible: false, effectivePrice: null } } })
  html = renderToStaticMarkup(React.createElement(BundlePrices, { bundle: value, detail: true })); assert(!html.includes('$')); assert(html.includes('condiciones'))
  value = clock.receiveCommercialData({ ...value, endsAt: asOf })
  html = renderToStaticMarkup(React.createElement(BundlePrices, { bundle: value, detail: true })); assert(html.includes('Actualizando precio'))
})
test('commercial inquiry preserves explicit tier prices and composition without internal fields', () => {
  const { commercialInquiryMessage, getCommercialInquiryHref } = load('features/whatsapp/utils/whatsapp-commercial-inquiry')
  const message = commercialInquiryMessage('Combo', [{ label: 'Mayorista', amount: 150 }], bundle.components)
  assert(message.includes('Mayorista estimado')); assert(message.includes('2 × Producto')); assert(message.includes('sujetos a confirmación'))
  assert(!/idProduct|idBundle|deposit|Purchase|WHOLESALE_REQUIRED/.test(message))
  const url = new URL(getCommercialInquiryHref(message)); assert.equal(url.hostname, 'wa.me'); assert.equal(url.searchParams.get('text'), message); assert.equal([...url.searchParams].length, 1)
  assert.equal(commercialInquiryMessage('Combo', [{ label: 'Minorista', amount: 0 }]), undefined)
})
test('in-flight requests deduplicate and cancel only after all consumers leave; no response caching', async () => {
  const { requestInFlight } = load('shared/api/inflight')
  let calls = 0, release, transportSignal
  const request = signal => { calls++; transportSignal = signal; return new Promise(resolve => { release = resolve }) }
  const a = new AbortController(), b = new AbortController()
  const first = requestInFlight('same', request, a.signal), second = requestInFlight('same', request, b.signal)
  a.abort(); await assert.rejects(first, { name: 'AbortError' }); assert.equal(transportSignal.aborted, false)
  release(123); assert.equal(await second, 123); assert.equal(calls, 1)
  const next = requestInFlight('same', request); assert.equal(calls, 2); release(456); assert.equal(await next, 456)
  const only = new AbortController()
  const canceled = requestInFlight('abort-all', signal => { transportSignal = signal; return new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('Canceled', 'AbortError')), { once: true })) }, only.signal)
  only.abort(); await assert.rejects(canceled, { name: 'AbortError' }); await Promise.resolve(); assert.equal(transportSignal.aborted, true)
})
test('public bundle API accepts missing message, direct detail, and preserves HTTP errors', async () => {
  const api = load('features/catalog/api/catalog.api'), http = load('shared/api/catalog-http').getCatalogHttp()
  let detail = false, status = 200
  http.defaults.adapter = async config => {
    if (status !== 200) { const axios = require('axios'); throw new axios.AxiosError('failure', 'ERR_BAD_RESPONSE', config, {}, { status, data: {}, config }) }
    return { status: 200, config, headers: {}, data: { status: true, data: detail ? { ...bundle, asOf, nextPriceChangeAt: null, wholesaleIsEstimate: true } : { items: [bundle], asOf, nextPriceChangeAt: null, wholesaleIsEstimate: true, pagination: { page: 1, limit: 20, totalRecords: 1, totalPages: 1 } } } }
  }
  assert.equal((await api.getCatalogBundles()).items.length, 1)
  detail = true; assert.equal((await api.getCatalogBundle('combo')).idBundle, 1)
  for (const code of [404, 500]) { status = code; await assert.rejects(api.getCatalogBundle('combo'), error => error.statusCode === code) }
})
test('shared clock keeps exactly one timer, pauses hidden pages and cleans up every subscriber', () => {
  const previous = { document: global.document, setTimeout: global.setTimeout, clearTimeout: global.clearTimeout }
  const document = new EventTarget(); document.visibilityState = 'visible'
  const timers = new Set(); let sequence = 0
  global.document = document
  global.setTimeout = () => { const id = ++sequence; timers.add(id); return id }
  global.clearTimeout = id => timers.delete(id)
  let first, second, deadline
  try {
    first = clock.subscribeCommercial(() => {}); second = clock.subscribeCommercial(() => {})
    deadline = clock.registerCommercialDeadline(() => 50)
    assert.equal(timers.size, 1)
    document.visibilityState = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); assert.equal(timers.size, 0)
    document.visibilityState = 'visible'; document.dispatchEvent(new Event('visibilitychange')); assert.equal(timers.size, 1)
    first(); first = undefined; assert.equal(timers.size, 1)
    second(); second = undefined; assert.equal(timers.size, 0)
    deadline(); deadline = undefined; assert.equal(timers.size, 0)
  } finally { first?.(); second?.(); deadline?.(); Object.assign(global, previous) }
})
