import { useStorefrontPricing } from '@/app/compositions/useStorefrontPricing'
import { prepareCartWhatsApp } from '@/app/compositions/prepare-cart-whatsapp'
import { trackInitiateCheckout } from '@/features/analytics'
import { Link } from 'react-router-dom'
import { useCartStore, CartItemRow, CartSummary, calculateCartPricing } from '@/features/cart'
import { WhatsAppCheckoutLink } from '@/features/whatsapp'
export function CartPage() {
  const items = useCartStore(state => state.items), verification = useCartStore(state => state.verification)
  const retry = useCartStore(state => state.retry), acknowledge = useCartStore(state => state.acknowledgeChanges)
  const clearCart = useCartStore(state => state.clearCart), pricing = useStorefrontPricing()
  const checkoutItems = pricing.lines.map(({ item, unitPrice, lineTotal }) => ({ kind: item.kind, name: item.name, quantity: item.quantity, unitPrice: unitPrice!, lineTotal: lineTotal!, ...(item.kind === 'BUNDLE' ? { components: item.components } : {}) }))
  const ready = verification.status === 'success' && pricing.canQuote && !verification.reviewRequired
  const trackCheckout = () => {
    const state = useCartStore.getState(), current = calculateCartPricing(state.items, state.verifiedPolicy, { products: state.physicalProducts, verified: state.verification.status === 'success' })
    if (current.canQuote) trackInitiateCheckout(current.lines.map(({ item, unitPrice }) => ({ idProduct: item.kind === 'BUNDLE' ? `bundle:${item.idBundle}` : item.idProduct, quantity: item.quantity, price: unitPrice! })))
  }
  return <div className="space-y-8">
    <h1 className="text-3xl font-semibold">Carrito</h1>
    <p className="text-sm text-muted-foreground">Productos y combos en una sola propuesta. El precio y la condición comercial son estimados; confirmamos cliente, precio, stock conjunto y entrega en Cajora.</p>
    {!items.length ? <div className="space-y-4 rounded-xl border bg-muted/30 p-6"><p>Tu carrito está vacío.</p><Link to="/productos" className="inline-flex min-h-11 items-center underline">Ver productos</Link><Link to="/combos" className="ml-5 inline-flex min-h-11 items-center underline">Ver combos</Link></div>
      : <>
        <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <ul className="min-w-0 space-y-4">{pricing.lines.map(({ key, ...line }) => <CartItemRow key={key} {...line} pricingType={pricing.effectivePricingType} verificationFailed={verification.failedKeys.includes(key)} />)}</ul>
          <div className="min-w-0 space-y-6 self-start">
            <CartSummary pricing={pricing} />
            {pricing.warnings.length > 0 && <ul className="space-y-2 rounded-lg border p-4 text-sm">{pricing.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>}
            {verification.changes.length > 0 && <section aria-label="Cambios en la propuesta" className="space-y-3 rounded-lg border p-4 text-sm"><ul>{verification.changes.map(change => <li key={change}>{change}</li>)}</ul>{verification.reviewRequired && <button type="button" className="min-h-11 underline" onClick={acknowledge}>Revisé los cambios de la propuesta</button>}</section>}
            {ready ? <WhatsAppCheckoutLink items={checkoutItems} pricingType={pricing.effectivePricingType} prepare={signal => prepareCartWhatsApp(undefined, signal)} onCheckout={trackCheckout} />
              : <div className="space-y-3 rounded-xl border bg-muted/30 p-5"><button type="button" disabled className="min-h-11 rounded-lg bg-primary px-5 py-3 text-primary-foreground opacity-50">Finalizar compra por WhatsApp</button>
                <p role="status" className="text-sm">{verification.status === 'loading' ? 'Verificando precio, componentes y disponibilidad…' : verification.reviewRequired ? 'Revisá los cambios de la propuesta antes de continuar.' : 'La propuesta todavía no es cotizable por completo. Revisá las condiciones y las líneas indicadas.'}</p>
                {verification.status === 'error' && <button type="button" className="min-h-11 underline" onClick={retry}>Reintentar verificación</button>}
                {verification.status !== 'loading' && pricing.blockingReasons.length > 0 && <ul className="space-y-2 text-sm">{pricing.blockingReasons.map(reason => <li key={reason}>{reason}</li>)}</ul>}
                <Link to="/contacto" className="inline-flex min-h-11 items-center underline">Consultar condiciones y disponibilidad</Link>
              </div>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-6"><Link to="/productos" className="min-h-11 py-3 underline">Seguir viendo productos</Link><Link to="/combos" className="min-h-11 py-3 underline">Ver combos</Link><button type="button" onClick={clearCart} className="min-h-11 py-3 text-sm underline">Vaciar carrito</button></div>
      </>}
  </div>
}
