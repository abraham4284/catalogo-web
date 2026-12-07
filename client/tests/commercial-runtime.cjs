const fs = require('node:fs'), path = require('node:path'), ts = require('typescript')
function runtime(overrides = {}, { realCatalog = false } = {}) {
  const root = path.resolve(__dirname, '../src'), cache = new Map(), values = new Map()
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k) } })
  function load(name) {
    name = name.replaceAll('\\', '/')
    if (overrides[name]) return overrides[name]
    if (name === 'features/cart') return { ...load('features/cart/store/cart.store'), ...load('features/cart/domain/pricing') }
    if (name === 'features/catalog') return { getCatalogBusiness() { throw Error('Use fixture API') }, getCatalogProductBySlug() { throw Error('Use fixture API') } }
    if (name === 'features/catalog/api/catalog.api' && !realCatalog) return { getCatalogBundle() { throw Error('Use fixture API') } }
    if (name === 'config/env') return { getWhatsAppNumber: () => '5491123456789' }
    const file = ['.ts', '.tsx', '/index.ts'].map(ext => path.resolve(root, name + ext)).find(fs.existsSync)
    if (!file) throw Error('Missing source ' + name)
    if (cache.has(file)) return cache.get(file).exports
    const module = { exports: {} }; cache.set(file, module)
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
    const req = value => value.startsWith('@/') ? load(value.slice(2)) : value.startsWith('.') ? load(path.relative(root, path.resolve(path.dirname(file), value))) : overrides[value] ?? require(value)
    new Function('require', 'module', 'exports', code)(req, module, module.exports)
    return module.exports
  }
  const clock = load('shared/commercial/commercial-clock'), mapper = load('app/compositions/catalog-cart-snapshot')
  const policy = { wholesaleEnabled: true, wholesaleQualificationType: 'QUANTITY', wholesaleMinimumQuantity: 3, wholesaleMinimumAmount: null }
  const product = (id = 1, patch = {}) => clock.receiveCommercialData({ idProduct: id, slug: 'producto-' + id, name: 'Producto ' + id, description: null, unitType: 'UNIT', price: 20, priceSale: 20, priceWholesale: 10, imageUrl: null, availabilityStatus: 'in_stock', stockAvailable: 1000, category: { idProductCategory: 1, name: 'Categoría', slug: 'categoria' }, saleMode: 'stock', availabilityNote: null, gallery: [], richContent: null, asOf: new Date().toISOString(), nextPriceChangeAt: null, promotions: { retail: null, wholesale: null }, ...patch })
  const bundle = (id = 1, components = [{ ...product(), quantity: 3 }], patch = {}) => clock.receiveCommercialData({ idBundle: id, slug: 'combo-' + id, name: 'Combo ' + id, description: null, imageUrl: null, mode: 'FIXED_PRICE', contractVersion: 2, canonicalMode: patch.mode ?? 'FIXED_PRICE', commercialSavings: null, components: components.map(({ idProduct, slug, name, imageUrl, quantity }) => ({ idProduct, slug, name, imageUrl, quantity })), stockAvailable: 100, availabilityStatus: 'in_stock', prices: { retail: { eligible: true, effectivePrice: 50, savings: 10, reason: null }, wholesale: { eligible: true, effectivePrice: 25, savings: 5, reason: 'CUSTOMER_QUALIFICATION_REQUIRED', warnings: [] } }, startsAt: null, endsAt: null, showCountdown: false, asOf: new Date().toISOString(), nextPriceChangeAt: null, wholesaleIsEstimate: true, ...patch })
  const api = (products, bundles, rule = policy) => {
    const calls = [], failedProducts = new Set(), failedBundles = new Set()
    let active = 0, maximum = 0
    async function fetch(kind, slug, values, failed, signal) {
      calls.push(kind + ':' + slug); active++; maximum = Math.max(maximum, active)
      try {
        await new Promise(resolve => setImmediate(resolve))
        if (signal?.aborted) throw new DOMException('Canceled', 'AbortError')
        if (failed.has(slug)) throw Error('503')
        const found = values.find(value => value.slug === slug)
        if (!found) throw Error('404')
        return clock.receiveCommercialData({ ...found, asOf: new Date().toISOString() })
      } finally { active-- }
    }
    return { calls, failedProducts, failedBundles, get maximum() { return maximum }, rule,
      product: (slug, signal) => fetch('PRODUCT', slug, products, failedProducts, signal),
      bundle: (slug, signal) => fetch('BUNDLE', slug, bundles, failedBundles, signal),
      business: async () => { calls.push('BUSINESS'); return { name: 'Vitruno', slug: 'vitruno', businessType: null, logoUrl: null, pricing: rule } },
    }
  }
  return { load, clock, mapper, product, bundle, api, policy, values, store: load('features/cart/store/cart.store').useCartStore,
    pricing: load('features/cart/domain/pricing').calculateCartPricing,
    verify: load('app/compositions/cart-catalog-revalidation').revalidateCartSources,
    dispose() { if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor); else delete globalThis.localStorage },
  }
}
const productApi = product => ({ product, bundle: async () => { throw Error('Unexpected bundle') }, business: async () => ({ name: 'Vitruno', slug: 'vitruno', businessType: null, logoUrl: null, pricing: { wholesaleEnabled: false, wholesaleQualificationType: 'AMOUNT', wholesaleMinimumAmount: null, wholesaleMinimumQuantity: null } }) })
module.exports = { runtime, productApi }
