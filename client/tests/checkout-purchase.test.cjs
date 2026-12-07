const test=require('node:test'),assert=require('node:assert/strict'),React=require('react')
const {renderToStaticMarkup:render}=require('react-dom/server'),{MemoryRouter}=require('react-router-dom')
const {runtime}=require('./commercial-runtime.cjs')
function environment(options={}) {
 const oldWindow=global.window,descriptor=Object.getOwnPropertyDescriptor(global,'sessionStorage'),values=options.values??new Map()
 let desktop=options.desktop??true
 global.window={matchMedia:query=>{assert.equal(query,'(min-width: 1024px) and (hover: hover) and (pointer: fine)');return {matches:desktop}}}
 Object.defineProperty(global,'sessionStorage',{configurable:true,value:{getItem:k=>{if(options.blocked)throw Error('Blocked');return values.get(k)??null},setItem:(k,v)=>{if(options.blocked)throw Error('Blocked');values.set(k,v)}}})
 const r=runtime(),ui=r.load('app/storefront-ui.store').useStorefrontUi,feedback=r.load('app/compositions/cart-add-feedback').showCartIntroduction
 const trigger={isConnected:true}
 return {r,ui,feedback,trigger,values,setDesktop:value=>desktop=value,close(){r.dispose();global.window=oldWindow;if(descriptor)Object.defineProperty(global,'sessionStorage',descriptor);else delete global.sessionStorage}}
}
test('first successful empty desktop addition opens with actual trigger; second and empty-again never repeat',()=>{
 const h=environment();try{
  assert(h.feedback({wasEmpty:true,trigger:h.trigger}));assert.equal(h.ui.getState().panel,'cart');assert.equal(h.ui.getState().returnFocus,h.trigger)
  h.ui.getState().closePanel();assert.equal(h.feedback({wasEmpty:false,trigger:h.trigger}),false);assert.equal(h.ui.getState().panel,null)
  assert.equal(h.feedback({wasEmpty:true,trigger:h.trigger}),false)
 }finally{h.close()}
})
test('persisted cart and touch additions do not demonstrate, including later empty state in that session',()=>{
 for(const options of [{desktop:false},{desktop:true}]){
  const h=environment(options);try{assert.equal(h.feedback({wasEmpty:options.desktop===false,trigger:h.trigger}),false);h.setDesktop(true);assert.equal(h.feedback({wasEmpty:true,trigger:h.trigger}),false);assert.equal(h.ui.getState().panel,null)}finally{h.close()}
 }
})
test('tab marker survives reload but independent empty tab starts independently; blocked storage has memory fallback',()=>{
 const shared=new Map(),first=environment({values:shared});assert(first.feedback({wasEmpty:true,trigger:first.trigger}));first.close()
 const reloaded=environment({values:shared});try{assert.equal(reloaded.feedback({wasEmpty:true,trigger:reloaded.trigger}),false)}finally{reloaded.close()}
 const other=environment();try{assert(other.feedback({wasEmpty:true,trigger:other.trigger}))}finally{other.close()}
 const blocked=environment({blocked:true});try{assert(blocked.feedback({wasEmpty:true,trigger:blocked.trigger}));blocked.ui.getState().closePanel();assert.equal(blocked.feedback({wasEmpty:true,trigger:blocked.trigger}),false)}finally{blocked.close()}
})
test('a session starting with persisted items cannot demonstrate after clearing them before the first buy',()=>{
 const h=environment();try{const initialize=h.r.load('app/compositions/cart-add-feedback').initializeCartIntroduction;initialize(false);initialize(true);assert.equal(h.feedback({wasEmpty:true,trigger:h.trigger}),false);assert.equal(h.ui.getState().panel,null)}finally{h.close()}
})
test('introduction never steals an open menu or uses a detached trigger',()=>{
 for(const menu of [false,true]){const h=environment();try{if(menu)h.ui.getState().openMenu(h.trigger);else h.trigger.isConnected=false;assert.equal(h.feedback({wasEmpty:true,trigger:h.trigger}),false);assert.equal(h.ui.getState().panel,menu?'menu':null)}finally{h.close()}}
})
function addHarness() {
 let toasts=0,events=0,callbacks=0,opened=false
 const overrides={react:{useRef:x=>({current:x}),useState:x=>[x,()=>{}],useEffect(){}},'shared/commercial/useCommercial':{useCommercialTick(){}},'features/cart/utils/show-cart-added-toast':{showCartAddedToast(){toasts++}}}
 const r=runtime(overrides),store=r.store
 overrides['features/cart/store/cart.store']={useCartStore:Object.assign(selector=>selector(store.getState()),{getState:store.getState})}
 const Button=r.load('features/cart/components/AddToCartButton').AddToCartButton
 return {r,store,draw(product){return Button({product,onAdded(){events++},onAddedFeedback(addition){callbacks++;assert.equal(addition.wasEmpty,store.getState().items.length===1&&store.getState().items[0].quantity===1);assert.equal(addition.trigger.isConnected,true);return opened}}).props.children[0]},get counts(){return {toasts,events,callbacks}},open:value=>opened=value,close(){r.dispose()}}
}
test('Comprar confirms PRODUCT and BUNDLE success once, suppressing only the demonstrated toast',()=>{
 for(const kind of ['PRODUCT','BUNDLE']){const h=addHarness();try{const input=kind==='PRODUCT'?h.r.mapper.toCartSnapshot(h.r.product()):h.r.mapper.toBundleCartSnapshot(h.r.bundle());h.open(true);let button=h.draw(input);assert.equal(button.props.children,'Comprar');button.props.onClick({currentTarget:{isConnected:true}});assert.deepEqual(h.counts,{toasts:0,events:1,callbacks:1});assert.equal(h.store.getState().items[0].quantity,1);h.open(false);button=h.draw(input);button.props.onClick({currentTarget:{isConnected:true}});assert.equal(h.store.getState().items[0].quantity,2);assert.deepEqual(h.counts,{toasts:1,events:2,callbacks:2})}finally{h.close()}}
})
test('invalid addition, unavailable item and stock ceiling produce no positive feedback or AddToCart callback',()=>{
 for(const mode of ['invalid','out','ceiling']){const h=addHarness();try{let input=h.r.mapper.toCartSnapshot(h.r.product());if(mode==='invalid')input={...input,priceSale:-1};if(mode==='out')input={...input,availabilityStatus:'out_of_stock',stockAvailable:0};if(mode==='ceiling'){input={...input,stockAvailable:1};h.store.getState().addItem(input)}const before=h.store.getState().items.length,button=h.draw(input);button.props.onClick({currentTarget:{isConnected:true}});assert.equal(h.store.getState().items.length,before);assert.deepEqual(h.counts,{toasts:0,events:0,callbacks:0})}finally{h.close()}}
})
test('read-only summary renders all lines in one scroll region with full total and commercial unit count',()=>{
 const r=runtime();try{
  const products=Array.from({length:19},(_,i)=>r.product(i+1)),items=products.map(p=>({...r.mapper.toCartSnapshot(p),quantity:1}));items.push({...r.mapper.toBundleCartSnapshot(r.bundle()),quantity:2})
  const pricing=r.pricing(items,r.policy,{products:Object.fromEntries(products.map(p=>[p.idProduct,r.mapper.toCartSnapshot(p)])),verified:true})
  assert.equal(pricing.effectiveSubtotal,240)
  const Summary=r.load('features/cart/components/CartSummary').CartSummary
  const markup=delivery=>render(React.createElement(MemoryRouter,null,React.createElement(Summary,{pricing,delivery},React.createElement('p',null,'Advertencia de prueba'))))
  const html=markup('Envío a domicilio');assert(html.includes('21 unidades comerciales'));assert(!html.includes('Ver los demás'));assert(!html.includes('<details'));assert.equal((html.match(/<li /g)||[]).length,20);assert(html.includes('overflow-y-auto'));assert(html.includes('[scrollbar-width:none]'));assert(html.includes('240,00'));assert(html.includes('A coordinar'));assert(!html.includes('Gratis'));assert(!html.includes('Advertencia de prueba'));assert(html.includes('Editar carrito'));assert(!html.includes('Finalizar'))
  assert(markup('Retiro en el local').includes('Sin costo de envío'))
  const pending={...pricing,effectiveSubtotal:null,lines:pricing.lines.map(line=>({...line,lineTotal:null}))};const awaiting=render(React.createElement(MemoryRouter,null,React.createElement(Summary,{pricing:pending})));assert(awaiting.includes('Pendiente de verificación'));assert(!awaiting.includes('$ 0'))
 }finally{r.dispose()}
})
test('delivery cards reuse actual location, safe link, no iframe; payment stays optional and clearable',()=>{
 const icons={};for(const name of ['MapPin','Truck','Bank','Money','ArrowUpRight'])icons['@phosphor-icons/react/dist/csr/'+name]={[name+'Icon']:()=>React.createElement('svg',{'aria-hidden':true})}
 const r=runtime(icons);try{
  const Fields=r.load('pages/cart/CheckoutPreferencesFields').CheckoutPreferencesFields,store=r.load('content/storefront-content').storefrontContent.physicalStore
  const paint=preferences=>render(React.createElement(Fields,{preferences,onChange(){}}))
  const empty=paint({});assert(!empty.includes('checked=""'));assert(empty.includes('required=""'));assert(empty.includes('Opcional'))
  const pickup=paint({delivery:'Retiro en el local',payment:'Transferencia'});assert(pickup.includes(store.address));assert(pickup.includes(store.city));assert(pickup.includes(store.mapsHref.replaceAll('&','&amp;')));assert(pickup.includes('target="_blank" rel="noopener noreferrer"'));assert(!pickup.includes('<iframe'));assert(pickup.includes('Sin preferencia de pago'))
  const shipping=paint({delivery:'Envío a domicilio'});assert(shipping.includes('Costo de envío a coordinar por WhatsApp'));assert(!shipping.includes(store.mapsHref));assert(!shipping.includes('Gratis'));assert(!/name="(address|dni|phone)"/.test(shipping))
 }finally{r.dispose()}
})
