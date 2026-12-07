const test=require('node:test'),assert=require('node:assert/strict'),React=require('react')
const {renderToStaticMarkup:render}=require('react-dom/server')
const {runtime}=require('./commercial-runtime.cjs')
const run=(name,fn)=>test(name,async()=>{const r=runtime();try{await fn(r)}finally{r.dispose()}})
run('notes normalize controls, CRLF and empty lines without losing meaningful line breaks',r=>{
 const normalize=r.load('features/whatsapp/domain/checkout-notes').normalizeCheckoutNotes
 assert.equal(normalize(undefined),'');assert.equal(normalize(' \r\n\t\u0000 \u0085'),'')
 assert.equal(normalize('  Pasar después de las 18:00.\r\n\r\n  Avisar\tpor WhatsApp.\u0000\u001b\u007f  '),'Pasar después de las 18:00.\nAvisar por WhatsApp.')
 assert.equal(normalize('\ud83dtexto\ude00'),'texto')
})
run('notes cap at 300 UTF-16 characters without splitting emoji or producing an invalid URL',r=>{
 const normalize=r.load('features/whatsapp/domain/checkout-notes').normalizeCheckoutNotes
 assert.equal(normalize('a'.repeat(400)).length,300);assert.equal(normalize('😀'.repeat(200)),'😀'.repeat(150))
 assert.equal(normalize('a'.repeat(299)+'😀'),'a'.repeat(299))
 const href=r.load('features/whatsapp/utils/whatsapp-checkout').getWhatsAppCheckoutHref([{name:'Producto',unitPrice:10,quantity:1,lineTotal:10}],'RETAIL',{delivery:'Retiro en el local',notes:'😀'.repeat(200)})
 assert(href);assert.equal((new URL(href).searchParams.get('text').match(/😀/gu)||[]).length,150)
})
run('empty note is omitted and multiline note appears once without changing commercial lines or totals',r=>{
 const build=r.load('features/whatsapp/domain/whatsapp-message').buildWhatsAppCheckoutMessage
 const rows=Object.freeze([Object.freeze({kind:'PRODUCT',name:'Producto A',unitPrice:10.5,quantity:2,lineTotal:21}),Object.freeze({kind:'BUNDLE',name:'Combo',unitPrice:25,quantity:1,lineTotal:25,components:[{name:'No debe enviarse',quantity:3}]})])
 const plain=build(rows,'WHOLESALE',{delivery:'Retiro en el local'})
 assert.equal(build(rows,'WHOLESALE',{delivery:'Retiro en el local',notes:' \r\n\t '}),plain)
 const noted=build(rows,'WHOLESALE',{payment:'Transferencia',delivery:'Envío a domicilio',notes:'  Coordinar después de las 18:00.\n\nAvisar antes. '})
 assert.equal((noted.match(/Indicaciones:/g)||[]).length,1);assert(noted.includes('Indicaciones: Coordinar después de las 18:00.\nAvisar antes.'));assert(noted.includes('46,00'));assert(!noted.includes('No debe enviarse'));assert.equal(noted.split('\n').filter(x=>x.startsWith('- ')).length,2)
})
run('wa.me encodes note punctuation and newlines exactly once while payment and delivery stay current',r=>{
 const get=r.load('features/whatsapp/utils/whatsapp-checkout').getWhatsAppCheckoutHref,rows=[{name:'Producto',unitPrice:10,quantity:1,lineTotal:10}]
 const notes='Café & té + 20%? #retiro / ñ 😀\nDespués de las 18:00.'
 const url=new URL(get(rows,'RETAIL',{delivery:'Retiro en el local',notes}))
 assert.deepEqual([...url.searchParams.keys()],['text']);assert(url.searchParams.get('text').includes('Indicaciones: '+notes));assert(!url.searchParams.get('text').includes('Pago:'))
 const changed=new URL(get(rows,'RETAIL',{delivery:'Envío a domicilio',payment:'Efectivo',notes:'Otro horario'})).searchParams.get('text')
 assert(changed.includes('Pago: Efectivo'));assert(changed.includes('Entrega: Envío a domicilio'));assert(changed.includes('Indicaciones: Otro horario'));assert(!changed.includes(notes))
})
run('verified synchronous preparation regenerates a note without API or commercial state mutations',async r=>{
 const product=r.product();r.store.getState().addItem(r.mapper.toCartSnapshot(product));const before=r.store.getState(),api=r.api([product],[])
 before.applyVerification(before.commerceRevision,await r.verify(before.items,api,new AbortController().signal))
 const state=r.store.getState(),calls=api.calls.length,prepare=r.load('app/compositions/prepare-cart-whatsapp').prepareCartWhatsApp
 const first=prepare({delivery:'Retiro en el local',notes:'Primera nota'}),second=prepare({delivery:'Retiro en el local',notes:'Segunda nota'})
 assert(first.href&&second.href);assert.notEqual(first.href,second.href);assert(first.isCurrent()&&second.isCurrent());assert.equal(api.calls.length,calls);assert.equal(r.store.getState(),state)
 r.store.getState().incrementItem('PRODUCT:1');assert.equal(second.isCurrent(),false)
})
test('Editar carrito delegates the real clicked trigger and summary contains no editing or finalize controls',()=>{
 const r=runtime({react:{useRef:()=>({current:null}),useEffect(){},useState:value=>[value,()=>{}]}})
 try{
  const p=r.mapper.toCartSnapshot(r.product()),pricing=r.pricing([{...p,quantity:1}],r.policy),Component=r.load('features/cart/components/CartSummary').CartSummary
  let trigger;const tree=Component({pricing,onEditCart:element=>trigger=element}),button=tree.props.children.at(-1)
  const element={isConnected:true};assert.equal(button.type,'button');assert.equal(button.props.children,'Editar carrito');button.props.onClick({currentTarget:element});assert.equal(trigger,element)
 }finally{r.dispose()}
})
run('all 1/3/6/20 rows are present in a single read-only scroll region; totals are outside it',r=>{
 const Summary=r.load('features/cart/components/CartSummary').CartSummary
 for(const count of [1,3,6,20]){
  const products=Array.from({length:count},(_,i)=>r.mapper.toCartSnapshot(r.product(i+1))),pricing=r.pricing(products.map(p=>({...p,quantity:1})),r.policy)
  const html=render(React.createElement(Summary,{pricing,onEditCart(){}}));assert.equal((html.match(/<li /g)||[]).length,count);assert.equal((html.match(/role="region"/g)||[]).length,1);assert(!/Ver los demás|<details|Aumentar cantidad|Disminuir cantidad|Eliminar|Finalizar/.test(html));assert(html.includes('[&amp;::-webkit-scrollbar]:hidden'));assert(html.indexOf('Total de mercadería')>html.indexOf('</ul>'));assert(html.includes('Editar carrito'))
 }
})
