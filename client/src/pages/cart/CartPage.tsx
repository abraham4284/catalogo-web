import { useStorefrontUi } from '@/app/storefront-ui.store'
import { CheckoutPreferencesFields } from './CheckoutPreferencesFields'
import { useLayoutEffect, useRef, useState } from 'react'
import type { CheckoutPreferences } from '@/features/whatsapp/types/whatsapp.types'
import { cartVerificationIsFresh } from '@/app/compositions/prepare-cart-whatsapp'
import { useCommercialTick } from '@/shared/commercial/useCommercial'
import { useStorefrontPricing } from '@/app/compositions/useStorefrontPricing'
import { prepareCartWhatsApp } from '@/app/compositions/prepare-cart-whatsapp'
import { trackInitiateCheckout } from '@/features/analytics'
import { Link } from 'react-router-dom'
import { useCartStore, CartSummary, calculateCartPricing } from '@/features/cart'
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
  const pricing = useStorefrontPricing()
  const ready = cartVerificationIsFresh() && pricing.canQuote
  const currentPreferences = useRef(preferences)
  useLayoutEffect(() => { currentPreferences.current = preferences }, [preferences])
  const snapshot = prepareCartWhatsApp(preferences)
  const prepared = { ...snapshot, reason: !preferences.delivery ? 'Elegí una modalidad de entrega para continuar.' : snapshot.reason, isCurrent: () => currentPreferences.current === preferences && snapshot.isCurrent?.() === true }
  const trackCheckout = () => {
    const state = useCartStore.getState(), current = calculateCartPricing(state.items, state.verifiedPolicy, { products: state.physicalProducts, verified: state.verification.status === 'success' })
    if (current.canQuote) trackInitiateCheckout(current.lines.map(({ item, unitPrice }) => ({ idProduct: item.kind === 'BUNDLE' ? `bundle:${item.idBundle}` : item.idProduct, quantity: item.quantity, price: unitPrice! })))
  }
  return <div className="space-y-8">
    <h1 className="text-3xl font-semibold">Finalizar compra</h1>
    <p className="text-sm text-muted-foreground">Revisá tus productos, elegí entrega y pago, y continuá por WhatsApp.</p>
    {!items.length ? <div className="space-y-4 rounded-xl border bg-muted/30 p-6"><p>Tu carrito está vacío.</p><Link to="/productos" className="inline-flex min-h-11 items-center underline">Ver productos</Link><Link to="/combos" className="ml-5 inline-flex min-h-11 items-center underline">Ver combos</Link></div>
      : <>
        <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1.8fr)_minmax(300px,1fr)]">
          <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
            <CheckoutPreferencesFields preferences={preferences} onChange={setPreferences} />
          </div>
          <section aria-labelledby="checkout-notes-label" className="min-w-0 space-y-3 rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:p-6 lg:col-start-1 lg:row-start-2">
            <h2 id="checkout-notes-label" className="text-lg font-semibold"><label htmlFor="checkout-notes">Indicaciones para tu pedido</label></h2>
            <p id="checkout-notes-help" className="text-sm text-muted-foreground">Opcional. Compartí una indicación para coordinar tu compra.</p>
            <textarea id="checkout-notes" value={preferences.notes ?? ''} maxLength={300} rows={3} aria-describedby="checkout-notes-help checkout-notes-count" placeholder="Ej.: Prefiero coordinar la entrega después de las 18:00." onChange={event => setPreferences(current => ({ ...current, notes: event.target.value }))} className="min-h-28 w-full resize-y rounded-xl border bg-background p-3 text-sm focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2" />
            <p id="checkout-notes-count" className="text-right text-xs tabular-nums text-muted-foreground">{(preferences.notes ?? '').length}/300</p>
          </section>
          <CartSummary pricing={pricing} delivery={preferences.delivery} onEditCart={trigger => useStorefrontUi.getState().openCart(trigger)} className="self-start lg:col-start-2 lg:row-start-1 lg:row-span-3" />
          <div className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-3">
            {pricing.warnings.length > 0 && <ul className="space-y-2 rounded-lg border p-4 text-sm">{pricing.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>}
            {verification.changes.length > 0 && <section aria-label="Cambios en la propuesta" className="space-y-3 rounded-lg border p-4 text-sm"><ul>{verification.changes.map(change => <li key={change}>{change}</li>)}</ul>{verification.reviewRequired && <button type="button" className="min-h-11 underline" onClick={acknowledge}>Revisé los cambios de la propuesta</button>}</section>}
            {ready ? <WhatsAppCheckoutLink prepared={prepared} onStale={retry} onCheckout={trackCheckout} />
              : <div className="space-y-3 border-t pt-5"><button type="button" disabled className="min-h-12 w-full rounded-lg bg-primary px-5 py-3 text-primary-foreground opacity-50">Finalizar compra por WhatsApp</button>
                <p role="status" className="text-sm">{verification.status === 'loading' ? 'Verificando precio, componentes y disponibilidad…' : verification.reviewRequired ? 'Revisá los cambios de la propuesta antes de continuar.' : 'La propuesta todavía no es cotizable por completo. Revisá las condiciones y las líneas indicadas.'}</p>
                {verification.status === 'error' && <button type="button" className="min-h-11 underline" onClick={retry}>Reintentar verificación</button>}
                {verification.status !== 'loading' && pricing.blockingReasons.length > 0 && <ul className="space-y-2 text-sm">{pricing.blockingReasons.map(reason => <li key={reason}>{reason}</li>)}</ul>}
                <Link to="/contacto" className="inline-flex min-h-11 items-center underline">Consultar condiciones y disponibilidad</Link>
              </div>}
          </div>
        </div>

      </>}
  </div>
}
