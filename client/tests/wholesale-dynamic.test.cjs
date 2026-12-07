const assert = require('node:assert/strict'), test = require('node:test')
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript')
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server')
const root = path.resolve(__dirname, '../src'), cache = new Map()
function load(name) {
  const base = path.resolve(root, name), file = ['.ts', '.tsx'].map(ext => base + ext).find(fs.existsSync)
  if (cache.has(file)) return cache.get(file).exports
  const module = { exports: {} }; cache.set(file, module)
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
  const req = value => value.startsWith('@/') ? load(value.slice(2)) : value.startsWith('.') ? load(path.relative(root, path.resolve(path.dirname(file), value))) : require(value)
  new Function('require', 'module', 'exports', code)(req, module, module.exports)
  return module.exports
}
const { calculateCartPricing: pricing } = load('features/cart/domain/pricing')
const { wholesalePolicySchema: policySchema } = load('shared/schemas/wholesale-policy')
const { catalogBusinessSchema, catalogProductListItemSchema, catalogProductDetailSchema } = load('features/catalog/schemas/catalog.schemas')
const { parsePersistedCart } = load('features/cart/store/cart.storage')
const { CartPricingStatus } = load('features/cart/components/CartPricingStatus')
const { buildWhatsAppCheckoutMessage } = load('features/whatsapp/domain/whatsapp-message')
const amount = { wholesaleEnabled:true, wholesaleQualificationType:'AMOUNT', wholesaleMinimumAmount:50000, wholesaleMinimumQuantity:null }
const quantity = { ...amount, wholesaleQualificationType:'QUANTITY', wholesaleMinimumAmount:null, wholesaleMinimumQuantity:3 }
const item = { kind: 'PRODUCT', idProduct:1, slug:'uno', name:'Uno', unitType:'UNIT', priceSale:20000, priceWholesale:10000, quantity:1, stockAvailable:20, availabilityStatus:'in_stock', imageUrl:null }
const business = { name:'Vitruno', slug:'vitruno', logoUrl:null, businessType:null }
const product = { ...item, description:null, price:20000, category:{idProductCategory:1,name:'Prueba',slug:'prueba'}, saleMode:'stock',availabilityNote:null,secondaryImageUrl:null,gallery:[],richContent:null }

test('active policy alone governs eligibility; inactive minima never impose a second condition', () => {
  for (const rule of [amount, quantity, {...amount,wholesaleMinimumQuantity:999999}, {...quantity,wholesaleMinimumAmount:99999999}, {...amount,wholesaleMinimumQuantity:NaN}, {...quantity,wholesaleMinimumAmount:-1}, {...amount,wholesaleEnabled:false,wholesaleMinimumAmount:null}]) assert(policySchema.safeParse(rule).success)
  assert.equal(pricing([{...item,quantity:3}], quantity).effectivePricingType, 'WHOLESALE')
  assert.equal(pricing([{...item,quantity:3}], amount).effectivePricingType, 'RETAIL')
  assert.equal(pricing([{...item,quantity:3,priceWholesale:1}], {...quantity,wholesaleMinimumAmount:999999}).effectivePricingType, 'WHOLESALE')
  assert.equal(pricing([{...item,priceWholesale:50000}], {...amount,wholesaleMinimumQuantity:999999}).effectivePricingType, 'WHOLESALE')
})

test('QUANTITY counts units, not lines, across SKUs and canonical unit types', () => {
  for (const minimum of [1,4,7]) {
    const rule={...quantity,wholesaleMinimumQuantity:minimum}
    assert.equal(pricing([{...item,quantity:minimum}],rule).effectivePricingType,'WHOLESALE')
    assert.equal(pricing([{...item,unitType:minimum===1?'KG':'UNIT',quantity:Math.max(minimum-1,1)}],rule).effectivePricingType,'RETAIL')
  }
  for (const count of [1,2,3,4]) assert.equal(pricing([{...item,quantity:count}],quantity).effectivePricingType, count>=3?'WHOLESALE':'RETAIL')
  const second = {...item,idProduct:2,slug:'dos'}
  assert.equal(pricing([{...item,quantity:2},second],quantity).effectivePricingType,'WHOLESALE')
  for (const unitType of ['KG','GRAM','LITER','METER']) {
    const mixed = pricing([{...item,quantity:2},{...second,unitType,quantity:10}],quantity)
    assert.equal(mixed.wholesaleCandidateQuantity,2); assert.equal(mixed.effectivePricingType,'RETAIL')
    const qualified = pricing([{...item,quantity:3},{...second,unitType,quantity:2}],quantity)
    assert.equal(qualified.effectivePricingType,'WHOLESALE')
    assert(qualified.lines.every(line=>line.unitPrice===10000))
  }
  const noUnits=pricing(['KG','GRAM','LITER','METER'].map((unitType,i)=>({...item,idProduct:i+1,unitType,quantity:100})),quantity)
  assert.equal(noUnits.wholesaleCandidateQuantity,0); assert.equal(noUnits.effectivePricingType,'RETAIL')
})

test('missing wholesale or any untrusted unit prevents quantity wholesale for the entire cart', () => {
  for (const unitType of [undefined,null,'unit','UNKNOWN']) {
    const result=pricing([{...item,quantity:3},{...item,idProduct:2,unitType}],quantity)
    assert.equal(result.effectivePricingType,'RETAIL'); assert(result.lines.every(line=>line.unitPrice===20000))
  }
  for (const priceWholesale of [null,undefined,0,-1,NaN,Infinity]) assert.equal(pricing([{...item,quantity:3},{...item,idProduct:2,priceWholesale}],quantity).effectivePricingType,'RETAIL')
})

test('AMOUNT preserves wholesale rounding at 49,999.99 / 50,000 / 50,000.01', () => {
  for (const [candidate,tier] of [[49999.99,'RETAIL'],[50000,'WHOLESALE'],[50000.01,'WHOLESALE']]) {
    const result=pricing([{...item,priceSale:80000,priceWholesale:candidate}],amount)
    assert.equal(result.wholesaleCandidateAmount,candidate); assert.equal(result.effectivePricingType,tier)
  }
  assert.equal(pricing([{...item,unitType:null,priceWholesale:50000}],amount).effectivePricingType,'RETAIL')
})

test('invalid active rules fail closed without breaking business or retail browsing', () => {
  for (const rule of [amount,quantity]) {
    const field=rule.wholesaleQualificationType==='AMOUNT'?'wholesaleMinimumAmount':'wholesaleMinimumQuantity'
    const invalid=[null,undefined,0,-1,NaN,Infinity,...(field==='wholesaleMinimumQuantity'?[1.5,Number.MAX_SAFE_INTEGER+1]:[])]
    for (const value of invalid) {
      const policy={...rule,[field]:value}
      assert.equal(policySchema.safeParse(policy).success,false)
      assert.equal(catalogBusinessSchema.parse({...business,pricing:policy}).pricing,null)
      const result=pricing([{...item,quantity:9}],policy)
      assert.equal(result.effectivePricingType,'RETAIL'); assert.equal(result.effectiveSubtotal,180000)
    }
  }
  for (const policy of [undefined,null,{...quantity,wholesaleQualificationType:'OTHER'},{...quantity,wholesaleQualificationType:undefined},{...quantity,wholesaleEnabled:false,wholesaleMinimumQuantity:null}]) assert.equal(pricing([{...item,quantity:9}],policy).effectivePricingType,'RETAIL')
  assert(catalogBusinessSchema.safeParse({...business,pricing:{wholesaleEnabled:false}}).success)
  const overflow=pricing([{...item,quantity:Number.MAX_SAFE_INTEGER}],quantity)
  assert.equal(overflow.effectivePricingType,'RETAIL'); assert.equal(overflow.totalsValid,false)
  assert(Object.values(overflow).filter(v=>typeof v==='number').every(Number.isFinite))
})

test('list and detail share canonical units; unknown units normalize to null instead of UNIT', () => {
  for (const schema of [catalogProductListItemSchema,catalogProductDetailSchema]) {
    for (const unitType of ['UNIT','KG','GRAM','LITER','METER']) assert.equal(schema.parse({...product,unitType}).unitType,unitType)
    for (const unitType of [undefined,null,'unit','unknown',1]) assert.equal(schema.parse({...product,unitType}).unitType,null)
  }
})

test('v3/v4/v5 hydration preserves products and quantities but requires fresh unit reconciliation', () => {
  for (const version of [3,4,5]) {
    const old = version===3 ? {...item,price:item.priceSale} : item
    const state=parsePersistedCart(JSON.stringify({version,state:{items:[{...old,quantity:3}]}}))
    assert.equal(state.items[0].quantity,3); assert.equal(state.items[0].unitType,version>=5?'UNIT':null); assert.equal(state.items[0].pendingVerification,true)
    assert.equal(state.items[0].priceSale,20000)
    assert.equal(pricing(state.items,quantity).effectivePricingType,'RETAIL')
    if(version===3) assert.equal(state.items[0].priceWholesale,null)
  }
})

test('Zustand persists v6, reconciles UNIT to KG, and keeps quantities through rehydrate', () => {
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage'), values=new Map()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)}})
  try {
    const {useCartStore:store}=load('features/cart/store/cart.store')
    store.getState().addItem(item); store.getState().addItem(item); store.getState().addItem(item)
    assert.equal(pricing(store.getState().items,quantity).effectivePricingType,'WHOLESALE')
    assert.equal(JSON.parse(values.get('catalogo-web-cart')).version,6)
    store.persist.rehydrate()
    assert.equal(store.getState().items[0].unitType,'UNIT'); assert.equal(store.getState().items[0].pendingVerification,true)
    assert.equal(pricing(store.getState().items,quantity).effectivePricingType,'RETAIL')
    store.getState().applyVerification(store.getState().commerceRevision,{snapshots:[item],products:{1:item},policy:quantity,failedKeys:[]})
    assert.equal(pricing(store.getState().items,quantity).effectivePricingType,'WHOLESALE')
    store.getState().reconcileItem({...item,unitType:'KG'})
    assert.equal(store.getState().items[0].quantity,3)
    assert.equal(pricing(store.getState().items,quantity).effectivePricingType,'RETAIL')
  } finally { if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);else delete globalThis.localStorage }
})

test('quantity UI uses plural, singular and ARIA units; invalid or incomplete states hide progress', () => {
  const render=p=>renderToStaticMarkup(React.createElement(CartPricingStatus,{pricing:p}))
  for (const [count,missing] of [[1,'Te faltan 2 unidades'],[2,'Te falta 1 unidad']]) {
    const html=render(pricing([{...item,quantity:count}],quantity))
    assert(html.includes(`${count} / 3 unidades`)); assert(html.includes(missing)); assert(html.includes(`aria-valuetext="${count} de 3 unidades"`));assert(!html.includes('$'))
  }
  assert(!render(pricing([{...item,unitType:null,quantity:3}],quantity)).includes('progressbar'))
  assert(!render(pricing([{...item,priceWholesale:null}],quantity)).includes('progressbar'))
  assert.equal(render(pricing([item],{...quantity,wholesaleMinimumQuantity:0})), '')
})

test('checkout message and summary use the same recalculated lines after policy/unit changes', () => {
  const {toCartSnapshot}=load('app/compositions/catalog-cart-snapshot')
  const rows=[{...item,quantity:3}]
  for (const result of [pricing(rows,quantity),pricing(rows,amount),pricing([{...toCartSnapshot({...item,unitType:'KG'}),quantity:3}],quantity)]) {
    const items=result.lines.map(({item,unitPrice,lineTotal})=>({name:item.name,quantity:item.quantity,unitPrice,lineTotal}))
    const message=buildWhatsAppCheckoutMessage(items,result.effectivePricingType)
    const {formatCurrency}=load('shared/utils/format-currency')
    assert(message.includes(formatCurrency(result.effectiveSubtotal)))
    assert(message.includes(result.effectivePricingType==='WHOLESALE'?'propuesta mayorista estimada':'propuesta minorista estimada'))
  }
})


test('storage echo comparison prevents cross-tab revalidation loops but detects all changed fields', () => {
 const {hasSamePersistedCart:same}=load('features/cart/store/cart.storage')
 const raw=JSON.stringify({version:6,state:{items:[item]}})
 assert(same(raw,[item]))
 for(const patch of [{unitType:'KG'},{priceSale:1},{priceWholesale:null},{stockAvailable:1},{quantity:2},{name:'Otro'}])assert.equal(same(raw,[{...item,...patch}]),false)
 assert.equal(same('{broken',[item]),false)
 assert.equal(same(JSON.stringify({version:4,state:{items:[item]}}),[item]),false)
})
