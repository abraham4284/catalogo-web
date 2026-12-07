import { useLayoutEffect, useRef, useState } from 'react'
import type { CheckoutPreferences } from '@/features/whatsapp/types/whatsapp.types'
import { cartVerificationIsFresh } from '@/app/compositions/prepare-cart-whatsapp'
import { useCommercialTick } from '@/shared/commercial/useCommercial'
import { useStorefrontPricing } from '@/app/compositions/useStorefrontPricing'
import { prepareCartWhatsApp } from '@/app/compositions/prepare-cart-whatsapp'
import { trackInitiateCheckout } from '@/features/analytics'
import { Link } from 'react-router-dom'
import { useCartStore, CartItemRow, CartSummary, calculateCartPricing } from '@/features/cart'
import { WhatsAppCheckoutLink } from '@/features/whatsapp'
export function CartPage() {
  const hasItems = useCartStore(state => state.items.length > 0)
  return <CartContent key={hasItems ? 'filled' : 'empty'} />
}
function CartContent() {
  const [preferences, setPreferences] = useState<CheckoutPreferences>({})
  useCommercialTick()
  // Subscribe to verification freshness and selection, not just the line references.
  useCartStore(state => state.verifiedAt)
  useCartStore(state => state.selectionRevision)

  const items = useCartStore(state => state.items), verification = useCartStore(state => state.verification)
  const retry = useCartStore(state => state.retry), acknowledge = useCartStore(state => state.acknowledgeChanges)
  const clearCart = useCartStore(state => state.clearCart), pricing = useStorefrontPricing()
  const ready = cartVerificationIsFresh() && pricing.canQuote
  const currentPreferences = useRef(preferences)
  useLayoutEffect(() => { currentPreferences.current = preferences }, [preferences])
  const snapshot = prepareCartWhatsApp(preferences)
  const prepared = { ...snapshot, isCurrent: () => currentPreferences.current === preferences && snapshot.isCurrent?.() === true }
  const trackCheckout = () => {
    const state = useCartStore.getState(), current = calculateCartPricing(state.items, state.verifiedPolicy, { products: state.physicalProducts, verified: state.verification.status === 'success' })
    if (current.canQuote) trackInitiateCheckout(current.lines.map(({ item, unitPrice }) => ({ idProduct: item.kind === 'BUNDLE' ? `bundle:${item.idBundle}` : item.idProduct, quantity: item.quantity, price: unitPrice! })))
  }
  return <div className="space-y-8">
    <h1 className="text-3xl font-semibold">Carrito</h1>
    <p className="text-sm text-muted-foreground">Productos y combos en un solo pedido. Confirmá la disponibilidad y coordiná tu compra por WhatsApp.</p>
    {!items.length ? <div className="space-y-4 rounded-xl border bg-muted/30 p-6"><p>Tu carrito está vacío.</p><Link to="/productos" className="inline-flex min-h-11 items-center underline">Ver productos</Link><Link to="/combos" className="ml-5 inline-flex min-h-11 items-center underline">Ver combos</Link></div>
      : <>
        <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <ul className="min-w-0 space-y-4">{pricing.lines.map(({ key, ...line }) => <CartItemRow key={key} {...line} pricingType={pricing.effectivePricingType} verificationFailed={verification.failedKeys.includes(key)} />)}</ul>
          <div className="min-w-0 space-y-6 self-start">
            <CartSummary pricing={pricing} />
            {pricing.warnings.length > 0 && <ul className="space-y-2 rounded-lg border p-4 text-sm">{pricing.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>}
            {verification.changes.length > 0 && <section aria-label="Cambios en la propuesta" className="space-y-3 rounded-lg border p-4 text-sm"><ul>{verification.changes.map(change => <li key={change}>{change}</li>)}</ul>{verification.reviewRequired && <button type="button" className="min-h-11 underline" onClick={acknowledge}>Revisé los cambios de la propuesta</button>}</section>}
            <section aria-label="Preferencias del pedido" className="space-y-5 rounded-xl border p-4">
              <fieldset className="space-y-2"><legend className="font-medium">¿Cómo preferís pagar?</legend><p className="text-xs text-muted-foreground">Opcional</p>
                {(['Efectivo', 'Transferencia'] as const).map(payment => <label key={payment} className="flex min-h-11 items-center gap-3"><input type="radio" name="payment" checked={preferences.payment === payment} onChange={() => setPreferences(p => ({ ...p, payment }))} />{payment}</label>)}
                {preferences.payment && <button type="button" className="min-h-11 text-sm underline" onClick={() => setPreferences(p => ({ ...p, payment: undefined }))}>Sin preferencia de pago</button>}
              </fieldset>
              <fieldset className="space-y-2" aria-describedby="delivery-help"><legend className="font-medium">¿Cómo querés recibir tu pedido?</legend>
                {(['Retiro en el local', 'Envío a domicilio'] as const).map(delivery => <label key={delivery} className="flex min-h-11 items-center gap-3"><input type="radio" name="delivery" required checked={preferences.delivery === delivery} onChange={() => setPreferences(p => ({ ...p, delivery }))} />{delivery}</label>)}
                <p id="delivery-help" className="text-xs text-muted-foreground">{preferences.delivery === 'Envío a domicilio' ? 'El costo del envío se confirma por WhatsApp' : !preferences.delivery ? 'Elegí una modalidad de entrega para finalizar.' : 'Coordinamos el retiro por WhatsApp.'}</p>
              </fieldset>
            </section>
            {ready ? <WhatsAppCheckoutLink prepared={prepared} onStale={retry} onCheckout={trackCheckout} />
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
