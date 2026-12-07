const test = require('node:test'), assert = require('node:assert/strict')
const React = require('react'), { renderToStaticMarkup: render } = require('react-dom/server')
const { MemoryRouter } = require('react-router-dom')
const { runtime } = require('./commercial-runtime.cjs')
const run = (name, fn) => test(name, async t => { const r = runtime(); try { await fn(r, t) } finally { r.dispose() } })
async function verified(r) {
  const p = r.product(), b = r.bundle()
  r.store.getState().addItem(r.mapper.toCartSnapshot(p)); r.store.getState().addItem(r.mapper.toBundleCartSnapshot(b))
  const api = r.api([p], [b]), state = r.store.getState()
  state.applyVerification(state.commerceRevision, await r.verify(state.items, api, new AbortController().signal))
  return api
}
run('direct checkout requires delivery, permits no payment and does not make GETs', async r => {
  const api = await verified(r), prepare = r.load('app/compositions/prepare-cart-whatsapp').prepareCartWhatsApp, calls = api.calls.length
  assert.equal(prepare().href, undefined)
  for (const delivery of ['Retiro en el local', 'Envío a domicilio']) for (const payment of [undefined, 'Efectivo', 'Transferencia']) {
    const prepared = prepare({ delivery, payment }), text = new URL(prepared.href).searchParams.get('text')
    assert(prepared.isCurrent()); assert(text.includes(`Entrega: ${delivery}`)); assert.equal(text.includes('Pago:'), !!payment)
    if (payment) assert(text.includes(`Pago: ${payment}`))
    assert(text.includes('35,00')); assert(!/Cajora|Incluye|estimad|stock conjunto|no reserva/.test(text))
  }
  assert.equal(api.calls.length, calls)
})
run('prepared link revokes on age, policy, source, review, hydration, selection and empty cart', async r => {
  await verified(r)
  const prepare = () => r.load('app/compositions/prepare-cart-whatsapp').prepareCartWhatsApp({ delivery: 'Retiro en el local' })
  const original = r.store.getState(), prepared = prepare(); assert(prepared.isCurrent())
  for (const patch of [
    { verifiedAt: performance.now() - 60_001 }, { verification: { ...original.verification, reviewRequired: true } },
    { verification: { ...original.verification, status: 'loading' } }, { verifiedPolicy: { ...r.policy, wholesaleEnabled: false } },
    { physicalProducts: {} }, { selectionRevision: original.selectionRevision + 1 },
  ]) { r.store.setState(patch); assert.equal(prepared.isCurrent(), false); r.store.setState(original) }
  r.store.getState().incrementItem('BUNDLE:1'); assert.equal(prepared.isCurrent(), false); assert.equal(prepare().href, undefined)
  r.store.setState(original); r.store.persist.rehydrate(); assert.equal(prepared.isCurrent(), false)
  r.store.getState().clearCart(); assert.equal(prepare().href, undefined)
})
run('one and five combos produce commercial lines only with authoritative totals and encoded names', r => {
  const build = r.load('features/whatsapp/domain/whatsapp-message').buildWhatsAppCheckoutMessage
  for (const quantity of [1, 5]) {
    const name = 'Combo especial & cuidado / nombre muy largo '.repeat(4)
    const text = build([{ kind: 'BUNDLE', name, quantity, unitPrice: 25.15, lineTotal: quantity * 25.15, components: [{ name: 'Componente privado', quantity: 3 }] }], 'WHOLESALE', { delivery: 'Envío a domicilio' })
    assert(text.includes(`${quantity} × ${name.trim()}`)); assert(!text.includes('Componente privado')); assert.equal(text.split('\n').filter(l => l.startsWith('Total:')).length, 1)
    assert(!text.includes('Pago:')); assert(!text.includes('envío:')); assert(text.includes('Subtotal:'))
  }
  assert.throws(() => build([{ name: 'A', quantity: 1, unitPrice: 10, lineTotal: 10 }], 'RETAIL', { delivery: 'Inventada' }))
})
test('badge announces actual independent tiers and rejects inconsistent percentages', () => {
  let policy = { wholesaleEnabled: true }
  const r = runtime({ 'features/catalog/store/business.store': { useCatalogPricing: () => policy } })
  try {
    const Badge = r.load('features/catalog/components/ProductPromotionBadge').ProductPromotionBadge
    const offer = (master, effective) => ({ idPromotion: 1, originalPrice: master, effectivePrice: effective, discountPercentage: 20, startsAt: null, endsAt: null, showCountdown: false })
    const p = r.product(1, { promotions: { retail: offer(20,16), wholesale: null } })
    const html = () => render(React.createElement(Badge,{product:p}))
    assert(/20 %/.test(html()) && /minorista/i.test(html()))
    p.promotions.wholesale=offer(10,8);assert(html().includes('OFERTAS'))
    p.promotions.retail=null;assert(/mayorista/i.test(html()))
    policy.wholesaleEnabled=false;assert.equal(html(),'');policy.wholesaleEnabled=true
    p.promotions.wholesale.discountPercentage=99;assert.equal(html(),'')
    p.promotions.wholesale=offer(10,8);p.promotions.wholesale.endsAt=new Date(Date.now()-1000).toISOString();assert.equal(html(),'')
  } finally { r.dispose() }
})
test('compact combo card keeps CTA inside article, omits component names, and never uses height filler', () => {
  const r = runtime({ 'features/catalog/store/business.store': { useCatalogPricing: () => ({ wholesaleEnabled: true }) } })
  try {
    const Card = r.load('features/catalog/components/BundleCard').BundleCard, b = r.bundle()
    b.name='Combo con nombre largo '.repeat(5); b.components[0].name='Nombre solo para el detalle'
    const html=render(React.createElement(MemoryRouter,null,React.createElement(Card,{bundle:b, actions:React.createElement('button',null,'Agregar combo')})))
    assert(html.includes('Incluye 3 artículos'));assert(!html.includes('Nombre solo para el detalle'));assert(!/mt-auto|h-full/.test(html))
    assert(html.indexOf('Agregar combo') < html.indexOf('</article>')); assert(!/estimado|Disponibilidad estimada/.test(html))
    assert.equal((html.match(/Solo mayoristas|Precio mayorista sujeto a condición/g)||[]).length,1)
  } finally { r.dispose() }
})
run('featured countdown uses shared clock, shows days, and hides without real urgency', r => {
  const Count=r.load('shared/commercial/CommercialCountdown').CommercialCountdown
  const snapshot=r.clock.receiveCommercialData({asOf:'2026-12-07T12:00:00.000Z'})
  const props={snapshot,showCountdown:true,endsAt:'2026-12-10T13:01:01.000Z',label:'Oferta minorista',variant:'featured'}
  let html=render(React.createElement(Count,props));assert(html.includes('¡OFERTA LIMITADA!'));assert(html.includes('días'));assert(html.includes('tabular-nums'))
  for(const patch of [{showCountdown:false},{endsAt:null},{endsAt:'2026-12-07T12:00:00.000Z'}]) assert.equal(render(React.createElement(Count,{...props,...patch})), '')
})
test('native checkout link has synchronous revocation and one event per valid action', () => {
  const r=runtime({react:{useState:x=>[x,()=>{}]}})
  try {
    const Component=r.load('features/whatsapp/components/WhatsAppCheckoutLink').WhatsAppCheckoutLink
    let valid=true,events=0,stale=0,prevented=0
    const element=Component({prepared:{href:'https://wa.me/123456789',isCurrent:()=>valid},onCheckout:()=>events++,onStale:()=>stale++})
    const a=element.props.children[0];assert.equal(a.type,'a');assert.equal(a.props.target,'_blank');assert.equal(a.props.rel,'noopener noreferrer')
    a.props.onClick({preventDefault(){prevented++}});assert.equal(events,1)
    valid=false;a.props.onClick({preventDefault(){prevented++}});assert.equal(events,1);assert.equal(stale,1);assert.equal(prevented,1); a.props.onAuxClick({button:1,preventDefault(){prevented++}});assert.equal(events,1);assert.equal(prevented,2)
  } finally { r.dispose() }
})
test('Combos is a permanent unique link in desktop, mobile and footer with active route and prefetch', () => {
  const prefetched = [], noop = () => {}, r = runtime({
    '@phosphor-icons/react/dist/csr/Gift': { GiftIcon: () => React.createElement('svg', { 'aria-hidden': true }) },
    '@phosphor-icons/react/dist/csr/ShoppingBag': { ShoppingBagIcon: () => React.createElement('svg', { 'aria-hidden': true }) },
    'app/compositions/useStorefrontPricing': { useStorefrontPricing: () => ({}) },
    'app/storefront-ui.store': { useStorefrontUi: () => ({ panel: 'menu', contentPanel: 'menu', closePanel: noop, closeForNavigation: noop }) },
    'shared/components/ui/SidePanel': { SidePanel: ({ children }) => children },
    'app/navigation-prefetch': { prefetchRoute: href => prefetched.push(href) },
  })
  try {
    const Header = r.load('shared/components/layout/StoreHeader').StoreHeader
    const Footer = r.load('shared/components/layout/StoreFooter').StoreFooter
    const Panels = r.load('app/compositions/StorePanels').StorePanels
    const wrap = element => render(React.createElement(MemoryRouter, { initialEntries: ['/combos'] }, element))
    const props = { cartCount: 0, cartTotal: null, cartOpen: false, menuOpen: false, onOpenCart: noop, onOpenMenu: noop, onPrefetchRoute: href => prefetched.push(href) }
    const elements = [Header(props), Footer({ note: '', onPrefetchRoute: props.onPrefetchRoute, onCookiePreferences: noop }), Panels()]
    function links(element) {
      if (!React.isValidElement(element)) return []
      return [...(element.props.to === '/combos' ? [element] : []), ...React.Children.toArray(element.props.children).flatMap(links)]
    }
    for (const element of elements) {
      const html = wrap(element), [link, ...duplicates] = links(element)
      assert.equal((html.match(/href="\/combos"/g) || []).length, 1)
      assert(link); assert.equal(duplicates.length, 0)
      link.props.onFocus(); link.props.onPointerEnter()
    }
    for (const element of [elements[0], elements[2]]) {
      const html = wrap(element)
      assert(/aria-current="page"/.test(html)); assert(html.includes('<svg'))
      assert(html.includes('focus-visible:'))
    }
    assert.deepEqual(prefetched, Array(6).fill('/combos'))
    assert.equal(r.load('shared/components/layout/store-navigation').storeNavigation.filter(link => link.href === '/combos').length, 1)
  } finally { r.dispose() }
})

test('focus and visibility coalesce after real absence and age; Escape/focus alone do not refresh', async t => {
  const saved={window:global.window,document:global.document,performance:global.performance}
  let now=0;const effects=[],w=new EventTarget(),d=new EventTarget();d.visibilityState='visible'
  global.window=w;global.document=d;global.performance={now:()=>now}
  t.mock.timers.enable({apis:['setTimeout']})
  const r=runtime({react:{useRef:x=>({current:x}),useEffect:fn=>effects.push(fn),useSyncExternalStore(){}}})
  try{
    let calls=0;r.load('shared/commercial/useCommercial').useCommercialRefresh(undefined,()=>calls++)
    const cleanups=effects.map(fn=>fn());w.dispatchEvent(new Event('focus'));w.dispatchEvent(new Event('keydown'));t.mock.timers.tick(100);assert.equal(calls,0)
    w.dispatchEvent(new Event('blur'));w.dispatchEvent(new Event('focus'));t.mock.timers.tick(100);assert.equal(calls,0)
    now=61_000;w.dispatchEvent(new Event('blur'));d.visibilityState='hidden';d.dispatchEvent(new Event('visibilitychange'));d.visibilityState='visible';d.dispatchEvent(new Event('visibilitychange'));w.dispatchEvent(new Event('focus'));t.mock.timers.tick(100);assert.equal(calls,1)
    cleanups.forEach(fn=>fn?.());now=200_000;w.dispatchEvent(new Event('blur'));w.dispatchEvent(new Event('focus'));t.mock.timers.tick(100);assert.equal(calls,1)
  }finally{r.dispose();global.window=saved.window;global.document=saved.document;global.performance=saved.performance;t.mock.timers.reset()}
})
