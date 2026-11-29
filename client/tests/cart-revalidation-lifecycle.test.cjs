const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript')
const root=path.resolve(__dirname,'../src')
function harness() {
 const refs=[],states=[],effects=[],cleanups=[],requests=[]
 let ri,si,ei,pending,items=[{idProduct:1,slug:'uno',name:'Uno',priceSale:20,priceWholesale:10,unitType:null,quantity:3,stockAvailable:10,availabilityStatus:'in_stock',imageUrl:null}]
 const hook={useRef:value=>{const i=ri++;return refs[i]??(refs[i]={current:value})},useState:value=>{const i=si++;if(!(i in states))states[i]=value;return[states[i],next=>{states[i]=typeof next==='function'?next(states[i]):next}]},useEffect:(fn,deps)=>{const i=ei++;if(!effects[i]||deps.some((v,n)=>v!==effects[i][n]))pending.push(()=>{cleanups[i]?.();cleanups[i]=fn()});effects[i]=deps}}
 const key=rows=>JSON.stringify(rows.map(({idProduct,slug})=>({idProduct,slug})))
 const snapshot=rows=>JSON.stringify(rows.map(({quantity,...rest})=>rest))
 const store={getState:()=>({items,reconcileItem:p=>{items=items.map(i=>i.idProduct===p.idProduct?{...p,quantity:i.quantity}:i)}})}
 const dependencies={getCartVerificationKey:key,getCartSnapshotKey:snapshot,revalidateCartProducts:(targets,fetch,signal)=>new Promise(resolve=>requests.push({targets,signal,resolve}))}
 const module={exports:{}}
 const output=ts.transpileModule(fs.readFileSync(path.join(root,'app/compositions/useCartCatalogRevalidation.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 new Function('require','module','exports',output)(name=>name==='react'?hook:name==='@/features/catalog'?{getCatalogProductBySlug:()=>{}}:name==='@/features/cart'?{useCartStore:store}:dependencies,module,module.exports)
 return {requests,get items(){return items},update:next=>{items=next},render(){ri=si=ei=0;pending=[];const value=module.exports.useCartCatalogRevalidation(items);pending.forEach(fn=>fn());return value},unmount(){cleanups.forEach(fn=>fn?.())}}
}
const tick=()=>new Promise(resolve=>setImmediate(resolve))

test('verification publishes reconciled units before success, avoids duplicate requests and preserves quantity changes',async()=>{
 const h=harness();assert.equal(h.render().status,'loading');assert.equal(h.requests.length,1)
 h.update(h.items.map(i=>({...i,quantity:4})));h.render();assert.equal(h.requests.length,1)
 h.requests[0].resolve({snapshots:[{...h.items[0],unitType:'UNIT'}],failedProductIds:[]});await tick()
 assert.equal(h.items[0].unitType,'UNIT');assert.equal(h.items[0].quantity,4)
 assert.equal(h.render().status,'success');assert.equal(h.requests.length,1)
 h.unmount()
})

test('external snapshot replacement blocks checkout immediately, aborts old work and ignores stale responses',async()=>{
 const h=harness();h.render();const first=h.requests[0]
 h.update(h.items.map(i=>({...i,priceSale:30})));assert.equal(h.render().status,'loading');assert(first.signal.aborted)
 first.resolve({snapshots:[{...h.items[0],priceSale:1,unitType:'UNIT'}],failedProductIds:[]});await tick()
 assert.equal(h.items[0].priceSale,30);assert.equal(h.render().status,'loading')
 h.requests[1].resolve({snapshots:[{...h.items[0],unitType:'KG'}],failedProductIds:[]});await tick()
 assert.equal(h.render().status,'success');assert.equal(h.items[0].unitType,'KG')
 h.update(h.items.map(i=>({...i,unitType:null})));assert.equal(h.render().status,'loading');assert.equal(h.requests.length,3)
 h.unmount();assert(h.requests[2].signal.aborted)
})

test('failed product validation stays blocked until explicit retry succeeds',async()=>{
 const h=harness();h.render();h.requests[0].resolve({snapshots:[],failedProductIds:[1]});await tick()
 const failed=h.render();assert.equal(failed.status,'error');assert.equal(h.requests.length,1)
 failed.retry();assert.equal(h.render().status,'loading');assert.equal(h.requests.length,2)
 h.requests[1].resolve({snapshots:[{...h.items[0],unitType:'UNIT'}],failedProductIds:[]});await tick();assert.equal(h.render().status,'success')
 h.unmount()
})
