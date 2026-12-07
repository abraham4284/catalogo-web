const test=require('node:test'),assert=require('node:assert/strict'),React=require('react'),{renderToStaticMarkup:render}=require('react-dom/server')
const {runtime}=require('./commercial-runtime.cjs')
const detail=require('./fixtures/f25-public-detail.json').data,page=require('./fixtures/f25-public-list.json').data
const run=(name,fn)=>test(name,async()=>{const r=runtime();try{await fn(r)}finally{r.dispose()}})
run('producer v2 fixtures parse directly and normalize list metadata into CUSTOM_PRICES without aliases',r=>{
 const s=r.load('features/catalog/schemas/bundle.schemas'),d=s.bundleDetailSchema.parse(detail),list=s.bundlesResponseSchema.parse(page)
 assert.equal(d.mode,'CUSTOM_PRICES');assert.equal(d.canonicalMode,'CUSTOM_PRICES');assert.equal(d.contractVersion,2);assert.deepEqual(d.commercialSavings,{amount:11610,percentage:33.17});assert.equal(list.items[0].asOf,page.asOf);assert.equal(list.items[0].nextPriceChangeAt,page.nextPriceChangeAt)
 for(const mode of ['FIXED_PRICE','AUTO_RETAIL','AUTO_WHOLESALE','CUSTOM_PRICES'])assert.equal(s.bundleDetailSchema.parse({...detail,mode,canonicalMode:mode,commercialSavings:null}).mode,mode)
})
run('network v2 rejects missing/wrong version, mismatched mode, invalid savings and dates',r=>{
 const schema=r.load('features/catalog/schemas/bundle.schemas').bundleDetailSchema
 assert(schema.safeParse({...detail,commercialSavings:{amount:.01,percentage:0}}).success)
 for(const patch of [{contractVersion:undefined},{contractVersion:1},{canonicalMode:undefined},{canonicalMode:'FIXED_PRICE'},{mode:'OTHER',canonicalMode:'OTHER'},{commercialSavings:undefined},{commercialSavings:{amount:-1,percentage:33}},{commercialSavings:{amount:11610,percentage:101}},{commercialSavings:{amount:11610,percentage:-1}},{asOf:'invalid'},{startsAt:'invalid'}])assert.equal(schema.safeParse({...detail,...patch}).success,false,JSON.stringify(patch))
})
run('commercial advantage uses backend 11610/33.17 HALF_UP, never same-tier 1990/7.84',r=>{
 const b=r.clock.receiveCommercialData({...detail}),benefit=r.load('features/catalog/utils/bundle-commercial-savings').getBundleCommercialSavings
 assert.deepEqual(benefit(b,true),{amount:11610,percentage:33});assert.equal(benefit(r.clock.receiveCommercialData({...b,commercialSavings:{amount:11610,percentage:33.5}}),true).percentage,34)
 for(const patch of [{commercialSavings:null},{prices:{...b.prices,retail:{...b.prices.retail,eligible:false}}},{prices:{...b.prices,wholesale:{...b.prices.wholesale,eligible:false}}},{prices:{...b.prices,wholesale:{...b.prices.wholesale,effectivePrice:35000}}},{prices:{...b.prices,wholesale:{...b.prices.wholesale,effectivePrice:36000}}},{commercialSavings:{amount:1,percentage:.01}},{commercialSavings:{amount:.01,percentage:0}}])assert.equal(benefit(r.clock.receiveCommercialData({...b,...patch}),true),null)
 assert.equal(benefit(b,false),null);r.clock.receiveCommercialData(b,performance.now()-2000);b.nextPriceChangeAt=new Date(Date.parse(b.asOf)+1000).toISOString();assert.equal(benefit(b,true),null)
})
test('card/detail communicate one advantage, retail remains unstruck and prior tier savings are absent',()=>{
 let enabled=true;const r=runtime({'features/catalog/store/business.store':{useCatalogPricing:()=>({wholesaleEnabled:enabled})}})
 try{const Prices=r.load('features/catalog/components/BundleCard').BundlePrices,b=r.clock.receiveCommercialData({...detail}),paint=showDetail=>render(React.createElement(Prices,{bundle:b,detail:showDetail}))
  let html=paint(false);assert.equal((html.match(/AHORRÁ/g)||[]).length,1);assert(html.includes('33%'));assert(!html.includes('<s>'));assert(!html.includes('7,84'));assert(!html.includes('1.990'));assert(html.indexOf('23.390')<html.indexOf('35.000'))
  html=paint(true);assert(html.includes('11.610'));assert(html.includes('comprando por mayor'));assert(!html.includes('1.990'));enabled=false;assert(!paint(true).includes('AHORRÁ'));assert(!paint(true).includes('23.390'))
 }finally{r.dispose()}
})
run('legacy v6 bundle without v2 fields and null-mode reference survive hydration with quantities pending verification',async r=>{
 const parse=r.load('features/cart/store/cart.storage').parsePersistedCart
 for(const mode of ['FIXED_PRICE','AUTO_RETAIL','AUTO_WHOLESALE',null]){
  const historical={...detail,kind:'BUNDLE',quantity:2,mode};delete historical.contractVersion;delete historical.canonicalMode;delete historical.commercialSavings
  const parsed=parse(JSON.stringify({version:6,state:{items:[historical]}}));assert.equal(parsed.items.length,1);assert.equal(parsed.items[0].quantity,2);assert(parsed.items[0].pendingVerification);assert.equal(r.pricing(parsed.items,r.policy).canQuote,false)
 }
 r.store.getState().addItem(r.mapper.toBundleCartSnapshot(r.clock.receiveCommercialData({...detail})))
 r.store.getState().incrementItem('BUNDLE:539');const raw=r.values.get('catalogo-web-cart');assert.equal(JSON.parse(raw).version,6);assert(!/contractVersion|canonicalMode|commercialSavings|11610/.test(raw));assert.equal(parse(raw).items[0].mode,'CUSTOM_PRICES');r.store.persist.rehydrate();assert.equal(r.store.getState().items.length,1);assert(r.store.getState().items[0].pendingVerification)
 const products=detail.components.map(c=>r.product(c.idProduct,{slug:c.slug,name:c.name,priceSale:20000,priceWholesale:15000})),api=r.api(products,[r.clock.receiveCommercialData({...detail})]),before=r.store.getState()
 before.applyVerification(before.commerceRevision,await r.verify(before.items,api,new AbortController().signal));assert.equal(r.store.getState().items[0].mode,'CUSTOM_PRICES');assert.equal(r.store.getState().items[0].quantity,2)
})
run('CUSTOM_PRICES selects effective tier prices without subtracting informational commercialSavings',r=>{
 const b=r.clock.receiveCommercialData({...detail}),products=detail.components.map(c=>r.mapper.toCartSnapshot(r.product(c.idProduct,{slug:c.slug,priceSale:20000,priceWholesale:15000}))),context={products:Object.fromEntries(products.map(p=>[p.idProduct,p])),verified:true}
 const row=q=>({...r.mapper.toBundleCartSnapshot(b),quantity:q})
 const retail=r.pricing([row(1)],r.policy,context);assert.equal(retail.effectivePricingType,'RETAIL');assert.equal(retail.effectiveSubtotal,35000);assert(retail.canQuote)
 const wholesale=r.pricing([row(2)],r.policy,context);assert.equal(wholesale.effectivePricingType,'WHOLESALE');assert.equal(wholesale.effectiveSubtotal,46780);assert.equal(wholesale.wholesaleCandidateQuantity,4);assert.equal(wholesale.totalSavings,3980);assert(wholesale.canQuote)
 const build=r.load('features/whatsapp/domain/whatsapp-message').buildWhatsAppCheckoutMessage,text=build(wholesale.lines.map(l=>({kind:l.item.kind,name:l.item.name,quantity:l.item.quantity,unitPrice:l.unitPrice,lineTotal:l.lineTotal})),'WHOLESALE',{delivery:'Retiro en el local',notes:'Coordinar horario'})
 assert(text.includes('46.780'));assert(text.includes('23.390'));assert(!text.includes('11.610'));assert(!text.includes('Incluye'))
 assert.equal(r.pricing([{...row(2),stockAvailable:0}],r.policy,context).canQuote,false)
 const expired=r.clock.receiveCommercialData({...b,endsAt:b.asOf});assert.equal(r.pricing([{...r.mapper.toBundleCartSnapshot(expired),quantity:2}],r.policy,context).canQuote,false)
})
run('bundle skeletons provide eight hidden noninteractive cards and accessible loading with matching breakpoints',r=>{
 const Skeletons=r.load('features/catalog/components/BundleSkeletons'),html=render(React.createElement(Skeletons.BundleGridSkeleton))
 assert.equal((html.match(/data-skeleton="bundle-card"/g)||[]).length,8);assert(html.includes('aria-busy="true"'));assert(html.includes('class="sr-only"'));assert(html.includes('Cargando combos…'));assert(html.includes('grid-cols-2'));assert(html.includes('md:grid-cols-3'));assert(html.includes('xl:grid-cols-4'));assert(html.includes('motion-safe:animate-pulse'));assert(!/<a |<button|<img|\$|AHORRÁ/.test(html))
 const d=render(React.createElement(Skeletons.BundleDetailSkeleton));assert(d.includes('aria-busy="true"'));assert(!/<a |<button|<img/.test(d))
})
test('real HTTP boundary negotiates v2 for list/detail, deduplicates by query and leaves products/business unchanged',async()=>{
 const r=runtime({'config/env':{getCatalogApiUrl:()=> 'http://catalog.invalid/api/public',getWhatsAppNumber:()=> '5491123456789'}},{realCatalog:true})
 try{
  const api=r.load('features/catalog/api/catalog.api'),http=r.load('shared/api/catalog-http').getCatalogHttp(),calls=[]
  http.defaults.adapter=async config=>{calls.push({url:config.url,params:config.params});await new Promise(resolve=>setImmediate(resolve));let data
   if(config.url==='/catalog/bundles')data=page;else if(config.url.includes('/bundles/'))data=detail;else if(config.url==='/catalog')data={name:'Vitruno',slug:'vitruno',businessType:null,logoUrl:null,pricing:{wholesaleEnabled:false,wholesaleQualificationType:'QUANTITY',wholesaleMinimumQuantity:null,wholesaleMinimumAmount:null}};else data={items:[],pagination:{page:1,currentPage:1,limit:12,total:0,totalRecords:0,totalPages:1}}
   return {status:200,config,headers:{'cache-control':'no-store'},data:{status:true,message:'OK',data}}
  }
  await Promise.all([api.getCatalogBundles({page:1,limit:4,search:'  dual  '}),api.getCatalogBundles({page:1,limit:4,search:'dual'})]);assert.equal(calls.length,1);assert.deepEqual(calls[0].params,{page:1,limit:4,search:'dual',contractVersion:2})
  await api.getCatalogBundle(detail.slug);assert.deepEqual(calls[1].params,{contractVersion:2})
  await api.getCatalogBundles({page:2,limit:4});assert.equal(calls.length,3);await api.getCatalogProducts({page:1,limit:12});await api.getCatalogBusiness();assert.equal(calls[3].params.contractVersion,undefined);assert.equal(calls[4].params,undefined)
  const count=calls.length;await assert.rejects(api.getCatalogBundles({contractVersion:1}));assert.equal(calls.length,count)
 }finally{r.dispose()}
})
