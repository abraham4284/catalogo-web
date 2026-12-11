const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript')
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{MemoryRouter}=require('react-router-dom')
const root=path.resolve(__dirname,'../src'),cache=new Map(),policy={wholesaleEnabled: true, wholesaleQualificationType: 'AMOUNT', wholesaleMinimumQuantity: null, wholesaleMinimumAmount:12345}
const noop=()=>null
let whatsappNumber = '5491123456789'
const shareBrowser = {}
const notifications = []
const contactEvents = []
let homeState = { status: 'success', data: { categories: [], products: { items: [] }, heroLoading: false } }
function load(name){
 if(name==='app/compositions/BundleCommerceActions')return{BundleCommerceActions:()=>null}
 const base=path.resolve(root,name)
 if(name==='config/env')return{getWhatsAppNumber:()=>whatsappNumber}
 if(name==='features/analytics')return{trackContact:source=>contactEvents.push(source)}
 if(name==='app/compositions/QuickCatalogActions')return{QuickCatalogActions:noop}
 if(base.endsWith(path.join('store','business.store')))return{useCatalogPricing:()=>policy}
 if(base===path.join(root,'features','catalog'))return{
  WholesaleNotice:load('features/catalog/components/ProductPrices').WholesaleNotice,
  useCatalogHome:()=>homeState,
  ProductCard:load('features/catalog/components/ProductCard').ProductCard,
  ProductCardSkeleton:load('features/catalog/components/ProductSkeletons').ProductCardSkeleton,
  useCatalogListing:()=>({categories:{status:'success',data:[]},products:{status:'success',data:{items:[],pagination:{totalPages:1,currentPage:1,totalRecords:0}}}}),
  ...load('features/catalog/utils/catalog-url'),
  CatalogSearch:noop,CategoryFilter:noop,CatalogErrorState:noop,CatalogLoadingState:noop,CatalogEmptyState:noop,ProductGrid:noop,CatalogPaginationControls:noop,
 }
 for(const component of ['HomeHero','HomeEditorial','HomeBuyingGuide'])if(base.endsWith(path.join('pages','home','components',component)))return{[component]:noop}
 if(base.endsWith(path.join('app','compositions','ProductCommerceActions')))return{ProductCommerceActions:noop}
 const file=['.ts','.tsx'].map(ext=>base+ext).find(file=>fs.existsSync(file))
 if(cache.has(file))return cache.get(file).exports
 const module={exports:{}};cache.set(file,module)
 const output=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText
 const req = name => {
  if (name.startsWith('@phosphor-icons/react/dist/csr/')) return { [name.split('/').at(-1) + 'Icon']: noop }
  if (name === '@base-ui/react/dialog') return { Dialog: { Close: ({ children, ...props }) => React.createElement('button', props, children) } }
  if (name === 'react-hot-toast') return {
   __esModule: true,
   default: {
    success: message => notifications.push(['success', message]),
    error: message => notifications.push(['error', message]),
   },
  }
  if (name.startsWith('@/')) return load(name.slice(2))
  if (name.startsWith('.')) return load(path.relative(root, path.resolve(path.dirname(file), name)))
  return require(name)
 }
 new Function('require','module','exports','navigator',output)(req,module,module.exports,shareBrowser);return module.exports
}
const render=(component,props)=>renderToStaticMarkup(React.createElement(MemoryRouter,null,React.createElement(component,props)))
const {ProductDetail}=load('features/catalog/components/ProductDetail')
const {storefrontContent,getProductFaq}=load('content/storefront-content')
const {formatCurrency}=load('shared/utils/format-currency')
const product={unitType:'UNIT',idProduct:1,slug:'producto',name:'Producto',description:'Descripción completa.',price:999,priceSale:22000,priceWholesale:19000,imageUrl:null,gallery:[],richContent:null,category:{slug:'categoria',name:'Categoría',idProductCategory:1},availabilityStatus:'in_stock',saleMode:'stock',availabilityNote:null,stockAvailable:10}

test('Home feed inserts categories in DOM order and renders each product only once', () => {
 const { HomeProductFeed } = load('pages/home/components/HomeProductFeed')
 const products = Array.from({ length: 12 }, (_, i) => ({ ...product, idProduct: i + 1, slug: 'producto-' + i, name: 'Producto ' + i }))
 const html = render(HomeProductFeed, {
  products: [...products, products[0], { ...products[1], idProduct: 99 }],
  categories: [{ idProductCategory: 1, name: 'Tecnología', slug: 'tecnologia' }],
 })
 assert.equal((html.match(/<article /g) || []).length, 12)
 assert.equal((html.slice(0, html.indexOf('id="home-categories"')).match(/<article /g) || []).length, 8)
 assert(html.indexOf('Ver Producto 7') < html.indexOf('id="home-categories"'))
 assert(html.indexOf('id="home-categories"') < html.indexOf('Ver Producto 8'))
 assert.equal((html.slice(html.indexOf('id="home-categories"')).match(/<article /g) || []).length, 4)
 assert.equal((html.match(/aria-label="Ver Producto 0"/g) || []).length, 1)
})

test('Home feed handles few products, missing categories and loading without fake product links', () => {
 const { HomeProductFeed } = load('pages/home/components/HomeProductFeed')
 const noCategories = render(HomeProductFeed, { products: [product], categories: [] })
 assert.equal((noCategories.match(/<li /g) || []).length, 1)
 assert(noCategories.includes('Seguí explorando el catálogo'))
 const loading = render(HomeProductFeed, { products: [], categories: [], loading: true })
 assert(loading.includes('Cargando productos'))
 assert(!loading.includes('<article '))
 assert(!loading.includes('href="/productos/producto"'))
})

test('Home uses the selected product in the feed or a separate card without repeating its SKU', () => {
 const { HomePage } = load('pages/home/HomePage')
 const saved = homeState
 try {
  homeState = { status: 'success', data: { categories: [], products: { items: [product] }, heroProduct: product, heroLoading: false } }
  const same = render(HomePage)
  assert.equal((same.match(/href="\/productos\/producto"/g) || []).length, 1)
  assert(!same.includes('home-opening'))
  assert(!same.includes('Próximamente'))
  assert(!same.includes('banner-proxima-apertura.webp'))
  homeState.data.heroProduct = { ...product, slug: 'externo' }
  const separate = render(HomePage)
  assert.equal((separate.match(/href="\/productos\/externo"/g) || []).length, 1)
 } finally {
  homeState = saved
 }
})

test('Home highlights only categories supplied by Cajora and preserves other links', () => {
 const { HomeCategories } = load('pages/home/components/HomeCategories')
 const categories = [
  { idProductCategory: 1, name: 'TECNOLOGÍA', slug: 'tech-local' },
  { idProductCategory: 2, name: 'Perfumes', slug: 'fragancias' },
  { idProductCategory: 3, name: 'Cables y carga', slug: 'cables-y-carga' },
  { idProductCategory: 4, name: 'Duplicado', slug: 'tech-local' },
  { idProductCategory: 5, name: ' Belleza y cuidado personal ', slug: 'cuidado' },
 ]
 const html = render(HomeCategories, { categories })
 assert.equal((html.match(/<img /g) || []).length, 3)
 for (const [slug, asset] of [['tech-local', 'tecnologia'], ['fragancias', 'perfumeria'], ['cuidado', 'belleza']]) {
  const link = html.split(`href="/productos?categoria=${slug}"`)[1]?.split('</a>')[0]
  assert(link?.includes(`src="/images/home/categoria-${asset}.webp"`))
 }
 const partial = render(HomeCategories, { categories: [categories[0], categories[2], categories[0]] })
 assert.equal((partial.match(/categoria=tech-local/g) || []).length, 1)
 assert(partial.includes('href="/productos?categoria=cables-y-carga"'))
 assert(!partial.includes('categoria-perfumeria.webp'))
 assert(!partial.includes('categoria-belleza.webp'))
 const fallback = render(HomeCategories, { categories: [
  { idProductCategory: 6, name: 'Auriculares', slug: 'auriculares' },
  categories[2],
 ] })
 assert(fallback.includes('href="/productos?categoria=auriculares"'))
 assert(fallback.includes('categoria-tecnologia.webp'))
 assert(fallback.includes('>Auriculares</span>'))
 assert(!fallback.includes('>Tecnología</span>'))
})

test('Home featured link preserves retail price and commercial state even without an image', () => {
 const { HomeFeaturedProduct } = load('pages/home/components/HomeFeaturedProduct')
 for (const [availabilityStatus, label] of [['in_stock', 'Disponible'], ['out_of_stock', 'Agotado'], ['on_order', 'Por encargo']]) {
  const html = render(HomeFeaturedProduct, { product: { ...product, availabilityStatus } })
  assert.equal((html.match(/<a /g) || []).length, 1)
  assert(html.includes('href="/productos/producto"'))
  assert(html.includes(formatCurrency(product.priceSale)))
  assert(html.includes(label))
  assert(html.includes('Sin imagen'))
  assert(html.includes('Ver producto'))
 }
 assert.equal(render(HomeFeaturedProduct, {}), '')
 assert.equal(render(HomeFeaturedProduct, { product: { ...product, name: ' ' } }), '')
})

test('catalog search explains product/category search with a visible label and keeps form constraints',()=>{
 const {CatalogSearch}=load('features/catalog/components/CatalogSearch')
 const html=render(CatalogSearch,{search:'auriculares',onSearch:()=>{}})
 assert(html.includes('<label for="catalog-search"'))
 assert(html.includes('>Buscar productos o categorías</label>'))
 assert(html.includes('placeholder="Ej. auriculares, perfumes, cargadores..."'))
 assert(html.includes('role="search"'))
 assert(html.includes('id="catalog-search"'))
 assert(html.includes('type="search"'))
 assert(html.includes('maxLength="150"'))
 assert(html.includes('value="auriculares"'))
 assert(html.includes('>Buscar</button>'))
 assert(html.includes('>Limpiar búsqueda</button>'))
})

test('catalog search submits explicitly, trims the term and clears through the existing callback',()=>{
 const r=require('./commercial-runtime.cjs').runtime({react:{useState:()=>[undefined,()=>{}]}, '@phosphor-icons/react/dist/csr/X':{XIcon:noop}})
 const {CatalogSearch}=r.load('features/catalog/components/CatalogSearch')
 const values=[],tree=CatalogSearch({search:'anterior',onSearch:value=>values.push(value)})
 const nativeFormData=global.FormData
 let prevented=0
 try{
  // Node has no HTMLFormElement: keep the real submit handler and supply its form boundary.
  global.FormData=class{constructor(form){return form}}
  assert.deepEqual(values,[])
  for(const value of ['auriculares','  bluetooth  ','   ']){
   tree.props.onSubmit({preventDefault:()=>prevented++,currentTarget:new Map([['search',value]])})
  }
 }finally{global.FormData=nativeFormData}
 assert.equal(prevented,3)
 assert.deepEqual(values,['auriculares','bluetooth',''])
 tree.props.children[1].props.children[2].props.onClick()
 assert.deepEqual(values,['auriculares','bluetooth','',''])
 r.dispose()
})

test('cards show out_of_stock once over the image and keep other states below prices',()=>{
 const {ProductCard}=load('features/catalog/components/ProductCard')
 for(const [availabilityStatus,label,stockAvailable] of [['out_of_stock','AGOTADO',20],['in_stock','Disponible',10],['on_order','Por encargo',0]]){
  const html=render(ProductCard,{product:{...product,availabilityStatus,stockAvailable}})
  const imageEnd=html.indexOf('</div>'),price=html.indexOf(formatCurrency(19000))
  assert.equal((html.match(new RegExp(`>${label}<`,'g'))||[]).length,1)
  if(availabilityStatus==='out_of_stock'){
   assert(html.indexOf('>AGOTADO<')<imageEnd)
   assert(!html.includes('>Agotado<'))
   assert(!html.includes('aria-hidden="true"'))
  }else{
   assert(!html.includes('AGOTADO'))
   assert(html.indexOf(`>${label}<`)>price)
  }
  assert(html.includes('href="/productos/producto"'))
  assert(html.includes('aria-label="Ver Producto"'))
 }
})

test('out_of_stock image badge survives missing imagery without hiding the fallback',()=>{
 const {ProductCardImage}=load('features/catalog/components/ProductCardImage')
 for(const imageUrl of [null,'https://example.test/product.png']){
  const html=render(ProductCardImage,{imageUrl,secondaryImageUrl:'https://example.test/secondary.png',name:'Producto',availabilityStatus:'out_of_stock',stockAvailable:0})
  assert.equal((html.match(/>AGOTADO</g)||[]).length,1)
  assert(!html.includes('aria-hidden="true"'))
  if(imageUrl)assert(html.includes('alt="Producto"'))
  else assert(html.includes('Sin imagen'))
 }
})

test('out_of_stock detail keeps its ordinary textual availability badge',()=>{
 const html=render(ProductDetail,{product:{...product,availabilityStatus:'out_of_stock'}})
 assert.equal((html.match(/>Agotado</g)||[]).length,1)
 assert(!html.includes('AGOTADO'))
})

test('detail keeps prices, status and actions without a global notice or redundant retail-only paragraph',()=>{
 for(const priceWholesale of[19000,null]){
  const html=render(ProductDetail,{product:{...product,priceWholesale},actions:React.createElement('button',null,'Agregar al carrito')})
  assert(html.includes(formatCurrency(22000)))
  assert(html.includes('Disponible'))
  assert(html.includes('Agregar al carrito'))
  assert(html.includes('Descripción completa.'))
  assert(!html.includes('Mayorista desde'))
  assert(!html.includes('Precio mayorista desde'))
  assert(!html.includes('Podés combinar productos de distintas categorías'))
  assert(!html.includes('Este producto se vende solo a precio minorista'))
  if(priceWholesale===null)assert.equal((html.match(/Solo minorista/g)||[]).length,1)
  else assert(html.includes(formatCurrency(19000)))
 }
})
test('order policy and short contextual FAQ are preserved without wholesale FAQ duplication',()=>{
 const html=render(ProductDetail,{product:{...product,availabilityStatus:'on_order',saleMode:'on_order'}})
 assert(html.includes(storefrontContent.orderProductNotice))
 assert.equal(getProductFaq('on_order').length,1)
 assert.equal(getProductFaq('in_stock').length,3)
 assert(!getProductFaq('on_order').some(item=>item.question.includes('mayorista')))
})
test('global notice is rendered by CatalogPage and removed from HomePage',()=>{
 const catalog=render(load('pages/catalog/CatalogPage').CatalogPage)
 const home=render(load('pages/home/HomePage').HomePage)
 const copy = '¿Querés acceder a precios mayoristas? Consultanos la condición mayorista vigente para tu compra.'
 const message = '¡Hola! Quisiera consultar las condiciones y los mínimos vigentes para acceder como cliente mayorista de VITRUNO. ¿Me pueden ayudar?'
 assert(catalog.includes(copy))
 assert(catalog.includes(`href="https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}" target="_blank" rel="noopener noreferrer"`))
 assert(catalog.includes('Consultar condiciones →'))
 assert(!catalog.includes(formatCurrency(policy.wholesaleMinimumAmount)))
 assert(!home.includes(copy))
})
test('FAQ contains the six wholesale questions beside the intact order group using native closed details',()=>{
 const wholesale=storefrontContent.faq.find(item=>item.question==='Compras minoristas y mayoristas')
 const order=storefrontContent.faq.find(item=>item.question==='Compras por encargo')
 assert(wholesale&&order)
 assert.deepEqual(wholesale.items.map(item=>item.question),[
 '¿Cuál es la diferencia entre precio minorista y mayorista?',
 '¿Cómo accedo a precios mayoristas?',
 '¿Cómo se calcula el mínimo mayorista?',
 '¿Qué pasa si no llego al mínimo?',
 '¿Qué significa “Solo minorista”?',
 '¿Ya soy cliente mayorista?',
 ])
 assert.equal(order.items.length,4)
 assert(order.items.some(item=>item.answer.includes('30%')&&item.answer.includes('70%')))
 const html=render(load('pages/faq/FaqPage').FaqPage)
 assert.equal((html.match(/<details /g)||[]).length,18)
 assert(!html.includes(' open='))
 assert(html.includes('Encontrá información sobre compras minoristas y mayoristas'))
})
test('wholesale FAQ explains conditions in commercial language without a hardcoded minimum',()=>{
 const group=storefrontContent.faq.find(item=>item.question==='Compras minoristas y mayoristas')
 const copy=group.items.map(item=>item.answer).join(' ')
 for(const text of['precio mayorista','importe de compra o cantidad de unidades','Podés comprar igualmente','no se activa automáticamente','WhatsApp'])assert(copy.includes(text))
 assert(!/\d|\$|wholesaleCandidate|pricingType|effectiveSubtotal|priceWholesale/.test(JSON.stringify(group)))
})

test('native share uses the public product URL and preserves silent cancellation', async () => {
 const { shareProduct } = load('features/catalog/utils/share-product')
 const payloads = []
 const clipboard = { writeText: () => assert.fail('Native share must not copy') }
 assert.equal(await shareProduct(product, { share: async payload => payloads.push(payload), clipboard }), 'shared')
 assert.deepEqual(payloads, [{
  title: 'Producto',
  text: 'Mirá Producto en VITRUNO',
  url: 'https://vitruno.com.ar/productos/producto',
 }])
 const share = async () => { throw new DOMException('Cancelled', 'AbortError') }
 assert.equal(await shareProduct(product, { share, clipboard }), 'cancelled')
})

test('share button copies on missing support or failure and reports clipboard failure accessibly', async () => {
 const { ProductShareButton } = load('features/catalog/components/ProductShareButton')
 const button = ProductShareButton(product)
 assert.equal(button.props['aria-label'], 'Compartir producto')
 const copied = []
 shareBrowser.clipboard = { writeText: async url => copied.push(url) }
 try {
  await button.props.onClick()
  shareBrowser.share = async () => { throw new Error('Share denied') }
  await button.props.onClick()
  shareBrowser.share = async () => { throw new DOMException('Cancelled', 'AbortError') }
  await button.props.onClick()
  assert.deepEqual(copied, Array(2).fill('https://vitruno.com.ar/productos/producto'))
  assert.deepEqual(notifications, Array(2).fill(['success', 'Enlace copiado']))
  delete shareBrowser.share
  shareBrowser.clipboard = { writeText: async () => { throw new Error('Clipboard denied') } }
  await button.props.onClick()
  assert.equal(notifications.at(-1)[0], 'error')
 } finally {
  delete shareBrowser.share
  delete shareBrowser.clipboard
  notifications.length = 0
 }
})

test('last unit appears over the card image and by detail availability only for in_stock with exactly one', () => {
 const { ProductCard } = load('features/catalog/components/ProductCard')
 for (const availabilityStatus of ['in_stock', 'out_of_stock', 'on_order']) {
  for (const stockAvailable of [0, 1, 2]) {
   const item = { ...product, availabilityStatus, stockAvailable }
   const card = render(ProductCard, { product: item })
   const detail = render(ProductDetail, { product: item })
   const lastUnit = availabilityStatus === 'in_stock' && stockAvailable === 1
   assert.equal(card.includes('ÚLTIMA UNIDAD'), lastUnit)
   assert.equal(detail.includes('ÚLTIMA UNIDAD'), lastUnit)
   if (lastUnit) assert(card.indexOf('ÚLTIMA UNIDAD') < card.indexOf('</div>'))
   assert.equal(card.includes('>AGOTADO<'), availabilityStatus === 'out_of_stock')
   assert.equal(card.includes('>Por encargo<'), availabilityStatus === 'on_order')
  }
 }
})

test('FAQ renders the wholesale message and help links while Contact remains available without WhatsApp config', () => {
 const { FaqPage } = load('pages/faq/FaqPage')
 const faq = render(FaqPage)
 const message = '¡Hola! Quisiera consultar las condiciones y los mínimos vigentes para acceder como cliente mayorista de VITRUNO. ¿Me pueden ayudar?'
 assert(faq.includes('¿No encontraste lo que buscabas?'))
 assert(faq.includes('href="/contacto"'))
 assert(faq.includes('>WhatsApp</a>'))
 assert(faq.includes('Consultar condiciones mayoristas por WhatsApp →'))
 assert(faq.includes(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`))
 const saved = whatsappNumber
 try {
  whatsappNumber = undefined
  const withoutWhatsApp = render(FaqPage)
  assert(withoutWhatsApp.includes('href="/contacto"'))
  assert(!withoutWhatsApp.includes('https://wa.me/'))
 } finally {
  whatsappNumber = saved
 }
})

test('Contact retains the form and exposes official social links and configured WhatsApp', () => {
 const { ContactPage } = load('pages/contact/ContactPage')
 const html = render(ContactPage)
 assert(html.includes('Congreso 1504'))
 assert(html.includes('San Miguel de Tucumán, Tucumán'))
 assert(html.includes('Lunes a sábados'))
 assert(html.includes('09:00 a 20:00 h'))
 assert(html.includes('id="contact-name"'))
 assert(html.includes('id="contact-email"'))
 assert(html.includes('id="contact-message"'))
 assert(html.includes('Continuar por WhatsApp'))
 for (const href of [
  'https://www.instagram.com/vitruno.ar/',
  'https://www.facebook.com/people/Vitruno/61595884155088/',
 ]) assert(html.includes(`href="${href}" target="_blank" rel="noopener noreferrer"`))
 assert(html.includes('Consultanos por WhatsApp'))
 assert(html.includes('https://www.google.com/maps?cid=6814538745617586702'))
 assert(!/TikTok|<address|<iframe/.test(html))
 const saved = whatsappNumber
 try {
  whatsappNumber = undefined
  const unconfigured = render(ContactPage)
  assert(!unconfigured.includes('Consultanos por WhatsApp'))
  assert(unconfigured.includes('El contacto por WhatsApp no está disponible'))
  assert(!unconfigured.includes('href="https://wa.me/'))
  assert(unconfigured.includes('Continuar por WhatsApp'))
 } finally {
  whatsappNumber = saved
 }
})


test('quick search names the real category and exposes a compact accessible search form', () => {
 const { QuickCatalogSearch } = load('features/catalog/components/QuickCatalogSearch')
 const html = render(QuickCatalogSearch, { categories: [product.category], filters: { page: 2, categorySlug: 'categoria', search: 'oud' }, onSearch: noop })
 assert(html.includes('Quitar filtro de categoría Categoría'))
 assert(html.includes('Buscando en:'))
 assert(html.includes('placeholder="¿Qué estás buscando?"'))
 assert(html.includes('enterKeyHint="search"'))
 assert(html.includes('maxLength="150"'))
 assert(html.includes('value="oud"'))
 assert(html.includes('Limpiar búsqueda'))
 assert(html.includes('Cerrar búsqueda'))
})

test('quick search safely represents unresolved categories without showing slugs as names', () => {
 const { QuickCatalogSearch } = load('features/catalog/components/QuickCatalogSearch')
 const html = render(QuickCatalogSearch, { categories: [], filters: { page: 1, categorySlug: 'unresolved-private-slug' }, onSearch: noop })
 assert(html.includes('Categoría seleccionada'))
 assert(!html.includes('unresolved-private-slug'))
 const global = render(QuickCatalogSearch, { categories: [], filters: { page: 1 }, onSearch: noop })
 assert(!global.includes('Quitar filtro de categoría'))
})


test('product breadcrumbs precede the main gallery once and retain canonical links', () => {
 const html = render(ProductDetail, { product: { ...product, imageUrl: '/cover.webp' } })
 assert.equal((html.match(/aria-label="Breadcrumb"/g) || []).length, 1)
 assert.equal((html.match(/<h1/g) || []).length, 1)
 assert(html.indexOf('aria-label="Breadcrumb"') < html.indexOf('src="/cover.webp"'))
 assert(html.includes('href="/productos?categoria=categoria"'))
 assert(html.includes('title="Producto"'))
 const { ProductDetailSkeleton } = load('features/catalog/components/ProductSkeletons')
 const skeleton = render(ProductDetailSkeleton, {})
 assert(skeleton.indexOf('h-11 w-full') < skeleton.indexOf('aspect-square'))
})


test('Home inserts categories after all three available products and handles empty responses', () => {
 const { HomeProductFeed } = load('pages/home/components/HomeProductFeed')
 const categories = [{ idProductCategory: 1, name: 'Tecnología', slug: 'tecnologia' }]
 const products = Array.from({ length: 3 }, (_, i) => ({ ...product, idProduct: i + 1, slug: 'short-' + i }))
 const html = render(HomeProductFeed, { products, categories })
 assert.equal((html.slice(0, html.indexOf('id="home-categories"')).match(/<article /g) || []).length, 3)
 const empty = render(HomeProductFeed, { products: [], categories: [] })
 assert(!empty.includes('<article ')); assert(!empty.includes('home-categories'))
 const realCategories = render(HomeProductFeed, { products: [], categories })
 assert(!realCategories.includes('<article ')); assert(realCategories.includes('home-categories'))
 const noCategories = render(HomeProductFeed, { products, categories: [] })
 assert.equal((noCategories.match(/<article /g) || []).length, 3)
 assert(!noCategories.includes('home-categories')); assert(!noCategories.includes('col-span-full'))
})

test('Home loading keeps twelve skeletons with categories after eight and two mobile columns', () => {
 const { HomeProductFeed } = load('pages/home/components/HomeProductFeed')
 const html = render(HomeProductFeed, { products: [], categories: [], loading: true })
 const list = html.slice(html.indexOf('<ul'), html.indexOf('</ul>'))
 assert.equal((list.match(/<li /g) || []).length, 13)
 const before = list.slice(0, list.indexOf('col-span-full'))
 assert.equal((before.match(/aria-hidden="true"><div/g) || []).length, 8)
 assert(list.includes('grid-cols-2')); assert(!list.includes('grid-cols-1'))
 assert(!list.includes('<article ')); assert(!list.includes('href='))
 const { ProductGridSkeleton } = load('features/catalog/components/ProductSkeletons')
 const grid = render(ProductGridSkeleton, {})
 assert(grid.includes('grid-cols-2')); assert(!grid.includes('grid-cols-1'))
})


test('footer location uses the supplied Vitruno embed before existing navigation and credit', () => {
 const { StoreFooter } = load('shared/components/layout/StoreFooter')
 const html = render(StoreFooter, { note:'Nota existente', onCookiePreferences:noop, onPrefetchRoute:noop })
 assert.equal((html.match(/<iframe/g) || []).length, 1)
 assert(html.includes('title="Ubicación de VITRUNO en Google Maps"'))
 assert(html.includes('!1s0x94225b7833ffa62f%3A0x5e921ae258ac1a0e!2sVitruno'))
 assert(html.includes('loading="lazy"'))
 assert(html.includes('allowFullScreen=""'))
 assert(html.includes('referrerPolicy="strict-origin-when-cross-origin"'))
 assert(html.indexOf('<iframe') < html.indexOf('aria-label="Navegación del pie"'))
 assert(html.includes('Nota existente'))
 assert(html.includes('Preferencias de cookies'))
 assert(html.includes('href="https://abrahamapas.onrender.com/" target="_blank" rel="noopener noreferrer"'))
 assert(html.includes('Abrahamdev'))
 assert(!html.includes('width="600"')); assert(!html.includes('height="450"'))
})


test('Contact location and WhatsApp each wrap icon and copy in one safe action, tracking once', () => {
 const { ContactPage } = load('pages/contact/ContactPage')
 const tree = ContactPage(), links = []
 function walk(node) {
  if (Array.isArray(node)) return node.forEach(walk)
  if (!node?.props) return
  if (node.type === 'a') links.push(node)
  walk(node.props.children)
 }
 walk(tree)
 const maps = links.filter(link => link.props.href === storefrontContent.physicalStore.mapsHref)
 const whatsapp = links.filter(link => link.props.href.startsWith('https://wa.me/'))
 assert.equal(maps.length, 1); assert.equal(whatsapp.length, 1)
 for (const link of [...maps, ...whatsapp]) {
  assert.equal(link.props.target, '_blank'); assert.equal(link.props.rel, 'noopener noreferrer')
  const children = link.props.children.type === React.Fragment ? link.props.children.props.children : link.props.children
  assert.equal(String(children[0]?.props?.['aria-hidden']), 'true')
  assert(children[1]?.props?.children)
 }
 const before = contactEvents.length; whatsapp[0].props.onClick()
 assert.deepEqual(contactEvents.slice(before), ['contact_page'])
 const html = render(ContactPage)
 assert(!html.includes('<iframe')); assert(!html.includes('mailto:')); assert(!html.includes('tel:'))
 assert(!html.includes('name="phone"')); assert(/(?:Correo electrónico|Email) \(opcional\)/.test(html))
 assert(html.includes('Los datos de')); assert(html.includes('no se guardan en el sitio'))
})
