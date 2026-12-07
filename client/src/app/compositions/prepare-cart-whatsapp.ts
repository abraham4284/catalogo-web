import { useCartStore } from '@/features/cart'
import { calculateCartPricing } from '@/features/cart/domain/pricing'
import { cartSelectionKey, cartSourceFingerprint } from '@/features/cart/domain/cart-identity'
import { getWhatsAppCheckoutHref } from '@/features/whatsapp/utils/whatsapp-checkout'
import type { CheckoutPreferences } from '@/features/whatsapp/types/whatsapp.types'

export const CART_VERIFICATION_WINDOW = 60_000
export function cartVerificationIsFresh(state = useCartStore.getState()) {
  return state.verification.status === 'success' && !state.verification.reviewRequired
    && state.verifiedSelectionRevision === state.selectionRevision
    && performance.now() - state.verifiedAt < CART_VERIFICATION_WINDOW
}
// Pure preparation from the coordinated, verified sources. Never fetch on click.
export function prepareCartWhatsApp(preferences: CheckoutPreferences = {}) {
  const verified = useCartStore.getState()
  if (!preferences.delivery || !cartVerificationIsFresh(verified)) return { reason: 'Elegí la entrega y verificá tu carrito antes de continuar.' }
  const pricing = calculateCartPricing(verified.items, verified.verifiedPolicy, { products: verified.physicalProducts, verified: true })
  if (!pricing.canQuote) return { reason: 'Revisá el precio y la disponibilidad de las líneas indicadas.' }
  const selection = cartSelectionKey(verified.items), fingerprint = cartSourceFingerprint(verified.items)
  const policy = JSON.stringify(verified.verifiedPolicy)
  const physical = cartSourceFingerprint(Object.values(verified.physicalProducts).map(product => ({ ...product, quantity: 1 })))
  const revision = verified.selectionRevision, at = verified.verifiedAt
  const items = pricing.lines.map(({ item, unitPrice, lineTotal }) => ({ kind: item.kind, name: item.name, quantity: item.quantity, unitPrice: unitPrice!, lineTotal: lineTotal! }))
  const href = getWhatsAppCheckoutHref(items, pricing.effectivePricingType, preferences)
  const isCurrent = () => {
    const state = useCartStore.getState()
    return cartVerificationIsFresh(state) && state.selectionRevision === revision && state.verifiedAt === at
      && cartSelectionKey(state.items) === selection && cartSourceFingerprint(state.items) === fingerprint
      && JSON.stringify(state.verifiedPolicy) === policy
      && cartSourceFingerprint(Object.values(state.physicalProducts).map(product => ({ ...product, quantity: 1 }))) === physical
      && calculateCartPricing(state.items, state.verifiedPolicy, { products: state.physicalProducts, verified: true }).canQuote
  }
  return href ? { href, pricing, isCurrent } : { reason: 'El contacto por WhatsApp no está configurado correctamente.' }
}
