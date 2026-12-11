const test = require('node:test'), assert = require('node:assert/strict'), React = require('react')
const { renderToStaticMarkup: render } = require('react-dom/server')
const { runtime } = require('./commercial-runtime.cjs')
const icons = { '@phosphor-icons/react/dist/csr/X': { XIcon: () => null }, '@phosphor-icons/react/dist/csr/MagnifyingGlass': { MagnifyingGlassIcon: () => null } }
function run(name, fn) { test(name, async () => { const r = runtime(); try { await fn(r) } finally { r.dispose() } }) }

run('search contract validates trimmed length before collapse, eight tokens, Unicode and literal symbols without fuzzy conversion', r => {
  const validate = r.load('features/catalog/utils/catalog-search').validateCatalogSearch
  for (const input of ['', 'a', 'x'.repeat(150), '  auricular\t F9\n ', 'F9 auricular', 'ÁRBOL 中文 %_!', 'a b c d e f g h']) assert.equal(validate(input).valid, true, input)
  assert.deepEqual(validate('  auricular\t F9\n '), { valid: true, value: 'auricular F9' })
  for (const input of ['x'.repeat(151), 'a b c d e f g h i', 'a' + ' '.repeat(150) + 'b']) assert.equal(validate(input).valid, false)
  assert.equal(validate('Stratech').value, 'Stratech'); assert.equal(validate('Extratech').value, 'Extratech')
})

run('URL filters preserve invalid text, normalize valid whitespace and keep independent search/category/page semantics', r => {
  const { readCatalogFilters: read, createCatalogSearchParams: params } = r.load('features/catalog/utils/catalog-url')
  const initial = read(new URLSearchParams({ categoria: 'perfumeria', search: '  auricular   F9 ', page: '3' }))
  assert.deepEqual(initial, { categorySlug: 'perfumeria', search: 'auricular F9', page: 3 })
  assert.deepEqual(Object.fromEntries(params({ ...initial, page: 1, categorySlug: undefined })), { search: 'auricular F9' })
  assert.deepEqual(Object.fromEntries(params({ ...initial, page: 1, search: '' })), { categoria: 'perfumeria' })
  assert.equal(params({ ...initial, categorySlug: 'tecnologia', page: 1 }).get('search'), 'auricular F9')
  assert.equal(params({ ...initial, page: 4 }).get('categoria'), 'perfumeria')
  for (const search of ['x'.repeat(151), 'a b c d e f g h i', 'a' + ' '.repeat(150) + 'b']) {
    const filters = read(new URLSearchParams({ search, categoria: 'perfumeria' }))
    assert.equal(filters.search, search); assert.equal(params(filters).get('search'), search)
  }
})

test('real products boundary rejects invalid searches before HTTP, preserves category AND, backend order and COUNT', async () => {
  const r = runtime({ 'config/env': { getCatalogApiUrl: () => 'http://fixture.invalid/api/public' } }, { realCatalog: true })
  try {
    const api = r.load('features/catalog/api/catalog.api'), calls = []
    const items = [r.product(8, { secondaryImageUrl: null }), r.product(2, { secondaryImageUrl: null })]
    r.load('shared/api/catalog-http').getCatalogHttp().defaults.adapter = async config => {
      calls.push(config.params)
      return { status: 200, config, headers: { 'cache-control': 'no-store' }, data: { status: true, message: 'OK', data: { items, pagination: { page: 2, currentPage: 2, limit: 24, total: 73, totalRecords: 73, totalPages: 4 } } } }
    }
    const result = await api.getCatalogProducts({ page: 2, limit: 24, search: '  auricular\tF9 ', categorySlug: 'perfumeria' })
    assert.deepEqual(calls[0], { page: 2, limit: 24, search: 'auricular F9', categorySlug: 'perfumeria' })
    assert.deepEqual(result.items.map(p => p.idProduct), [8, 2]); assert.equal(result.pagination.totalRecords, 73)
    for (const search of ['x'.repeat(151), 'a b c d e f g h i', 'a' + ' '.repeat(150) + 'b']) await assert.rejects(api.getCatalogProducts({ search }))
    assert.equal(calls.length, 1)
    for (const search of ['F9 auricular', '%_!', 'x'.repeat(150), 'a b c d e f g h', 'a', '']) await api.getCatalogProducts({ search })
    assert.equal(calls[2].search, '%_!'); assert.equal(calls.at(-1).search, undefined)
    assert(calls.slice(1).every(c => c.categorySlug === undefined))
  } finally { r.dispose() }
})

test('invalid URL suppresses product fetch only, keeps categories, and URL changes abort stale responses', async () => {
  const states = [], effects = [], calls = [], pending = []
  let si = 0, ei = 0, categoryCalls = 0
  const hooks = {
    useState: value => { const i = si++; if (!(i in states)) states[i] = value; return [states[i], next => { states[i] = typeof next === 'function' ? next(states[i]) : next }] },
    useCallback: fn => fn,
    useEffect: (fn, deps) => { const i = ei++, prev = effects[i]; if (!prev || deps.some((x, n) => x !== prev.deps[n])) { prev?.cleanup?.(); effects[i] = { deps }; pending.push(() => { effects[i].cleanup = fn() }) } },
  }
  const r = runtime({ react: hooks, 'shared/commercial/useCommercial': { useCommercialRefresh() {} }, 'features/catalog/api/catalog.api': {
    getCatalogCategories: async () => { categoryCalls++; return [{ slug: 'perfumeria', name: 'Perfumería', idProductCategory: 1 }] },
    getCatalogProducts: (query, signal) => new Promise(resolve => calls.push({ query, signal, resolve })),
  } })
  try {
    const useListing = r.load('features/catalog/hooks/useCatalogListing').useCatalogListing
    const paint = filters => { si = ei = 0; const value = useListing(filters); pending.splice(0).forEach(fn => fn()); return value }
    const invalid = { page: 1, search: 'x'.repeat(151), categorySlug: 'perfumeria' }
    assert(paint(invalid).searchError); await Promise.resolve(); assert.equal(calls.length, 0); assert.equal(categoryCalls, 1)
    assert.equal(paint(invalid).categories.status, 'success')
    const a = { ...invalid, search: 'auricular F9' }, b = { ...a, search: 'F9 auricular' }
    paint(a); assert.equal(calls.length, 1); paint(b); assert(calls[0].signal.aborted)
    calls[0].resolve({ items: ['stale'] }); await Promise.resolve(); assert.equal(paint(b).products.status, 'loading')
    calls[1].resolve({ items: ['current'] }); await Promise.resolve(); assert.deepEqual(paint(b).products.data.items, ['current'])
    assert(paint(invalid).searchError); assert(calls[1].signal.aborted); assert.equal(paint(invalid).products.status, 'loading'); assert.equal(calls.length, 2)
  } finally { effects.forEach(e => e.cleanup?.()); r.dispose() }
})

test('both forms submit explicitly, reject invalid drafts, and chip removal uses confirmed URL search', () => {
  const submissions = [], errors = [], r = runtime({ ...icons, react: { useState: () => [undefined, value => errors.push(value)] } })
  const original = global.FormData
  global.FormData = class { constructor(form) { return form } }
  function find(node, predicate) {
    if (Array.isArray(node)) return node.map(n => find(n, predicate)).find(Boolean)
    return node?.props && (predicate(node) ? node : find(node.props.children, predicate))
  }
  try {
    const filters = { page: 3, search: 'confirmada', categorySlug: 'perfumeria' }
    const Main = r.load('features/catalog/components/CatalogSearch').CatalogSearch
    const Quick = r.load('features/catalog/components/QuickCatalogSearch').QuickCatalogSearch
    for (const tree of [Main({ search: filters.search, categorySlug: filters.categorySlug, onSearch: text => submissions.push([text, filters.categorySlug]), onRemoveCategory: () => submissions.push([filters.search, undefined]) }), Quick({ categories: [], filters, onSearch: (...args) => submissions.push(args) })]) {
      const before = submissions.length
      assert.equal(find(tree, n => n.type === 'input').props.onChange, undefined)
      tree.props.onSubmit({ preventDefault() {}, currentTarget: new Map([['search', 'a b c d e f g h i']]) })
      assert.equal(submissions.length, before); assert(errors.at(-1).includes('8 términos'))
      tree.props.onSubmit({ preventDefault() {}, currentTarget: new Map([['search', '  F9\t auricular ']]) })
      assert.deepEqual(submissions.at(-1), ['F9 auricular', 'perfumeria'])
      const chip = find(tree, n => n.type.name === 'ActiveCategoryChip')
      chip.props.onRemove(); assert.deepEqual(submissions.at(-1), ['confirmada', undefined])
      find(tree, n => n.type === 'button' && n.props.children === 'Limpiar búsqueda').props.onClick()
      assert.deepEqual(submissions.at(-1), ['', 'perfumeria'])
    }
  } finally { global.FormData = original; r.dispose() }
})

test('category chips expose real names/fallback and invalid URL errors are linked to the main input', () => {
  const r = runtime(icons)
  try {
    const Main = r.load('features/catalog/components/CatalogSearch').CatalogSearch
    const props = { search: 'x'.repeat(151), categorySlug: 'perfumeria', categories: [{ slug: 'perfumeria', name: 'Perfumería y cuidado personal', idProductCategory: 1 }], onSearch() {}, onRemoveCategory() {} }
    const html = render(React.createElement(Main, props))
    assert(html.includes('Quitar filtro de categoría Perfumería y cuidado personal')); assert(html.includes('Buscando en:'))
    assert(html.includes('aria-invalid="true"')); assert(html.includes('aria-describedby="catalog-search-error"')); assert(html.includes('role="alert"')); assert(html.includes('min-h-11 min-w-11'))
    const fallback = render(React.createElement(Main, { ...props, categories: [] }))
    assert(fallback.includes('Categoría seleccionada')); assert(!fallback.includes('>perfumeria<'))
  } finally { r.dispose() }
})
