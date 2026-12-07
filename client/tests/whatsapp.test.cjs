const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function loadWhatsApp() {
  const cache = new Map()
  const runtimeEnv = {}
  const root = path.resolve(__dirname, '../src')
  function load(relative) {
    const filename = path.resolve(root, `${relative}.ts`)
    if (cache.has(filename)) return cache.get(filename).exports
    const module = { exports: {} }
    cache.set(filename, module)
    const source = fs.readFileSync(filename, 'utf8').replaceAll('import.meta.env', 'runtimeEnv')
    const output = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText
    const localRequire = (specifier) => {
      if (specifier.startsWith('@/')) return load(specifier.slice(2))
      if (specifier.startsWith('.')) return load(path.relative(root, path.resolve(path.dirname(filename), specifier)))
      return require(specifier)
    }
    new Function('require', 'module', 'exports', 'runtimeEnv', output)(localRequire, module, module.exports, runtimeEnv)
    return module.exports
  }
  return { load, runtimeEnv }
}

test('message has quantities, prices, totals and confirmation without mutating items', () => {
  const { load } = loadWhatsApp()
  const { buildWhatsAppCheckoutMessage: build } = load('features/whatsapp/domain/whatsapp-message')
  const { formatCurrency } = load('shared/utils/format-currency')
  const items = Object.freeze([
    Object.freeze({ name: ' Producto\nEspecial\t& café ', unitPrice: 10000, quantity: 2, lineTotal: 20000 }),
    Object.freeze({ name: 'Producto B', unitPrice: 5000, quantity: 1, lineTotal: 5000 }),
  ])
  const message = build(items)
  assert.ok(message.includes(`- 2 x Producto: Producto Especial & café — ${formatCurrency(10000)} c/u — subtotal ${formatCurrency(20000)}`))
  assert.ok(message.includes(`- 1 x Producto: Producto B — ${formatCurrency(5000)} c/u — subtotal ${formatCurrency(5000)}`))
  assert.ok(message.includes(`Total estimado de mercadería: ${formatCurrency(25000)}`))
  assert.ok(message.includes('confirmar en Cajora cliente, precio final, stock conjunto y entrega'))
  assert.equal(message.split('\n').filter((line) => line.startsWith('- ')).length, 2)
  assert.equal(build(items), message)
  assert.equal(items[0].name, ' Producto\nEspecial\t& café ')
  assert.ok(build([items[1]]).includes(`Total estimado de mercadería: ${formatCurrency(5000)}`))
  const updated = build([{ name: 'Producto actualizado', unitPrice: 12000, quantity: 2, lineTotal: 24000, stockAvailable: 9876, availabilityStatus: 'in_stock', slug: 'slug-interno', idProduct: 6543 }])
  assert.ok(updated.includes(`Total estimado de mercadería: ${formatCurrency(24000)}`))
  assert.ok(updated.includes(formatCurrency(12000)))
  for (const forbidden of ['9876', '6543', 'slug-interno', 'stockAvailable', 'availabilityStatus', 'in_stock']) assert.equal(updated.includes(forbidden), false)
})

test('empty or invalid message inputs do not produce a checkout', () => {
  const { load } = loadWhatsApp()
  const { buildWhatsAppCheckoutMessage: build } = load('features/whatsapp/domain/whatsapp-message')
  assert.throws(() => build([]))
  for (const item of [
    { name: '  ', unitPrice: 10, quantity: 1 },
    { name: 'Producto', unitPrice: Infinity, quantity: 1 },
    { name: 'Producto', unitPrice: 10, quantity: 0 },
    { name: 'Producto', unitPrice: 10, quantity: 1.5 },
  ]) assert.throws(() => build([item]))
})

test('wa.me URL encodes special characters into exactly one text parameter', () => {
  const { load } = loadWhatsApp()
  const { buildWhatsAppUrl: build } = load('features/whatsapp/utils/whatsapp-url')
  const message = 'Café & té?\nPrecio $10 + 20% #consulta / ñ 😀'
  const phone = '5493811234567' // Documentary fixture only; never opened or sent.
  const href = build(phone, message)
  assert.equal(href, `https://wa.me/${phone}?text=${encodeURIComponent(message)}`)
  const url = new URL(href)
  assert.equal(url.origin, 'https://wa.me')
  assert.equal(url.searchParams.get('text'), message)
  assert.deepEqual([...url.searchParams.keys()], ['text'])
  for (const invalid of ['', '+5493811234567', '549 3811234567', '1234567', '1'.repeat(16), '../unsafe']) {
    assert.throws(() => build(invalid, message))
  }
})

test('number configuration is lazy, strict and unavailable configuration is safe', () => {
  const { load, runtimeEnv } = loadWhatsApp()
  const { getWhatsAppNumber } = load('config/env')
  const { getWhatsAppCheckoutHref } = load('features/whatsapp/utils/whatsapp-checkout')
  const items = [{ name: 'Producto', unitPrice: 10, quantity: 2, lineTotal: 20 }]
  assert.throws(() => getWhatsAppNumber())
  assert.equal(getWhatsAppCheckoutHref(items), undefined)
  for (const number of ['', '+5493811234567', '549381-1234567', ' 5493811234567 ', '1234567', '1'.repeat(16)]) {
    runtimeEnv.VITE_WHATSAPP_NUMBER = number
    assert.throws(() => getWhatsAppNumber())
    assert.equal(getWhatsAppCheckoutHref(items), undefined)
  }
  runtimeEnv.VITE_WHATSAPP_NUMBER = '5493811234567'
  assert.equal(getWhatsAppNumber(), '5493811234567')
  const before = structuredClone(items)
  assert.ok(getWhatsAppCheckoutHref(items).startsWith('https://wa.me/5493811234567?text='))
  assert.deepEqual(items, before)
  assert.equal(getWhatsAppCheckoutHref([]), undefined)
})

test('product inquiry normalizes names and includes published price without stock or IDs', () => {
  const { load } = loadWhatsApp()
  const { buildWhatsAppProductInquiryMessage: build } = load('features/whatsapp/domain/whatsapp-product-inquiry')
  const { formatCurrency } = load('shared/utils/format-currency')
  const product = Object.freeze({ name: '  Producto\n& café 😀 ', price: 35000, availabilityStatus: 'in_stock', stockAvailable: 9876, idProduct: 6543 })
  const message = build(product)
  assert.ok(message.includes('Producto & café 😀'))
  assert.ok(message.includes(`Precio publicado: ${formatCurrency(35000)}`))
  assert.ok(message.includes('confirmar precio y disponibilidad'))
  for (const forbidden of ['stockAvailable', '9876', '6543', 'depósito', 'idProduct']) assert.equal(message.includes(forbidden), false)
  const unavailable = build({ ...product, availabilityStatus: 'out_of_stock' })
  assert.ok(unavailable.includes('consultar por la disponibilidad de Producto & café 😀'))
  assert.ok(unavailable.includes('Precio publicado:'))
  const onOrder = build({ ...product, availabilityStatus: 'on_order' })
  assert.ok(onOrder.startsWith('Hola, quiero consultar por encargo:'))
  assert.ok(onOrder.includes('¿Me confirmás modelo o variante, disponibilidad, precio final, plazo de entrega y el anticipo del 30%'))
  for (const forbidden of ['9876', '6543', 'stockAvailable', 'idProduct']) assert.equal(onOrder.includes(forbidden), false)
  const { getWhatsAppProductInquiryLabel: label } = load('features/whatsapp/domain/whatsapp-product-inquiry')
  assert.deepEqual(['in_stock', 'out_of_stock', 'on_order'].map(label), ['Consultar ahora', 'Consultar disponibilidad', 'Consultar y encargar'])
  assert.equal(product.name, '  Producto\n& café 😀 ')
  assert.throws(() => build({ ...product, name: '  ' }))
  assert.throws(() => build({ ...product, price: Infinity }))
})

test('individual inquiry URL encodes one text parameter and tolerates missing configuration', () => {
  const { load, runtimeEnv } = loadWhatsApp()
  const { getWhatsAppProductInquiryHref: href } = load('features/whatsapp/utils/whatsapp-product-inquiry')
  const { buildWhatsAppProductInquiryMessage: message } = load('features/whatsapp/domain/whatsapp-product-inquiry')
  const product = { name: 'Café & té? #1 + 😀', price: 50, availabilityStatus: 'in_stock' }
  assert.equal(href(product), undefined)
  runtimeEnv.VITE_WHATSAPP_NUMBER = 'invalid'
  assert.equal(href(product), undefined)
  runtimeEnv.VITE_WHATSAPP_NUMBER = '5493811234567'
  for (const availabilityStatus of ['in_stock', 'out_of_stock', 'on_order']) {
    const input = { ...product, availabilityStatus }
    const url = new URL(href(input))
    assert.equal(url.origin, 'https://wa.me')
    assert.equal(url.searchParams.get('text'), message(input))
    assert.deepEqual([...url.searchParams.keys()], ['text'])
  }
})

test('contact validates required fields, optional email and bounded lengths', () => {
  const { load } = loadWhatsApp()
  const { whatsAppContactSchema: schema } = load('features/whatsapp/schemas/whatsapp-contact.schema')
  assert.deepEqual(schema.parse({ name: '  Ana\n Pérez ', message: ' Hola\r\nGracias ' }), { name: 'Ana Pérez', email: '', message: 'Hola\nGracias' })
  for (const input of [
    { name: ' ', message: 'Hola' }, { name: 'Ana', message: ' ' },
    { name: 'a'.repeat(81), message: 'Hola' }, { name: 'Ana', message: 'a'.repeat(2001) },
    { name: 'Ana', message: 'Hola', email: 'inválido' },
    { name: 'Ana', message: 'Hola', email: 'a'.repeat(255) },
  ]) assert.equal(schema.safeParse(input).success, false)
  assert.equal(schema.safeParse({ name: 'a'.repeat(80), message: 'a'.repeat(2000), email: '' }).success, true)
})

test('contact message is separate, normalized and does not mutate input', () => {
  const { load } = loadWhatsApp()
  const { buildWhatsAppContactMessage: build } = load('features/whatsapp/domain/whatsapp-contact-message')
  const input = Object.freeze({ name: ' Ana\nPérez ', email: ' ana@example.com ', message: ' Café & té? 😀\r\nGracias ' })
  assert.equal(build(input), 'Hola, soy Ana Pérez.\n\nEmail: ana@example.com\n\nConsulta:\nCafé & té? 😀\nGracias')
  assert.equal(build({ name: 'Ana', message: 'Consulta' }), 'Hola, soy Ana.\n\nConsulta:\nConsulta')
  assert.equal(input.name, ' Ana\nPérez ')
  assert.throws(() => build({ name: '', message: 'Hola' }))
})

test('contact URL uses existing lazy configuration and encodes the message once', () => {
  const { load, runtimeEnv } = loadWhatsApp()
  const { getWhatsAppContactHref: href } = load('features/whatsapp/utils/whatsapp-contact')
  const { buildWhatsAppContactMessage: message } = load('features/whatsapp/domain/whatsapp-contact-message')
  const input = { name: 'Ana', email: '', message: 'Café & té? #1 + 😀\nSegunda línea' }
  assert.equal(href(input), undefined)
  runtimeEnv.VITE_WHATSAPP_NUMBER = 'invalid'
  assert.equal(href(input), undefined)
  runtimeEnv.VITE_WHATSAPP_NUMBER = '5493811234567'
  const url = new URL(href(input))
  assert.equal(url.origin, 'https://wa.me')
  assert.equal(url.pathname, '/5493811234567')
  assert.equal(url.searchParams.get('text'), message(input))
  assert.deepEqual([...url.searchParams.keys()], ['text'])
  assert.equal(href({ ...input, email: 'invalid' }), undefined)
})

test('general floating inquiry uses the exact message and configured number safely', () => {
  const { load, runtimeEnv } = loadWhatsApp()
  const { getWhatsAppGeneralInquiryHref: href, GENERAL_WHATSAPP_MESSAGE } = load('features/whatsapp/utils/whatsapp-general-inquiry')
  assert.equal(GENERAL_WHATSAPP_MESSAGE, '¡Hola! Quisiera realizar una consulta sobre los productos de VITRUNO. ¿Me pueden ayudar?')
  for (const number of [undefined, '', '123', '+5491123456789', 'invalid']) {
    runtimeEnv.VITE_WHATSAPP_NUMBER = number
    assert.equal(href(), undefined)
  }
  runtimeEnv.VITE_WHATSAPP_NUMBER = '5491123456789'
  const url = new URL(href())
  assert.equal(url.origin, 'https://wa.me')
  assert.equal(url.pathname, '/5491123456789')
  assert.equal(url.searchParams.get('text'), GENERAL_WHATSAPP_MESSAGE)
  assert.equal([...url.searchParams].length, 1)
})
