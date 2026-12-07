import { useCartStore } from '@/features/cart'
import { calculateCartPricing } from '@/features/cart/domain/pricing'
import { cartSelectionKey, cartSourceFingerprint } from '@/features/cart/domain/cart-identity'
import { getWhatsAppCheckoutHref } from '@/features/whatsapp/utils/whatsapp-checkout'
import { getCatalogBusiness, getCatalogProductBySlug } from '@/features/catalog'
import { getCatalogBundle } from '@/features/catalog/api/catalog.api'
import { revalidateCartSources, type CartSourcesApi } from './cart-catalog-revalidation'

const api = { product: getCatalogProductBySlug, bundle: getCatalogBundle, business: getCatalogBusiness }
export async function prepareCartWhatsApp(sourcesApi: CartSourcesApi = api, signal: AbortSignal = new AbortController().signal) {
  const before = useCartStore.getState()
  if (!before.items.length || before.verification.reviewRequired) return { reason: 'Revisá los cambios de tu selección antes de continuar.' }
  const selection = cartSelectionKey(before.items), fingerprint = cartSourceFingerprint(before.items)
  const sources = await revalidateCartSources(before.items, sourcesApi, signal)
  const current = useCartStore.getState()
  if (!sources || signal.aborted || current.commerceRevision !== before.commerceRevision || current.selectionRevision !== before.selectionRevision
    || current.attempt !== before.attempt || cartSelectionKey(current.items) !== selection || cartSourceFingerprint(current.items) !== fingerprint) {
    current.retry()
    return { reason: 'La selección cambió mientras verificábamos. Revisala y volvé a continuar.' }
  }
  current.applyVerification(before.commerceRevision, sources)
  const verified = useCartStore.getState()
  const pricing = calculateCartPricing(verified.items, verified.verifiedPolicy, { products: verified.physicalProducts, verified: verified.verification.status === 'success' })
  if (verified.verification.reviewRequired) return { reason: 'Cambió el precio, la composición, la condición o la disponibilidad. Revisá los cambios antes de abrir WhatsApp.' }
  if (!pricing.canQuote) return { reason: 'La propuesta todavía no tiene precio y disponibilidad verificables para todas sus líneas.' }
  const items = pricing.lines.map(({ item, unitPrice, lineTotal }) => ({ kind: item.kind, name: item.name, quantity: item.quantity, unitPrice: unitPrice!, lineTotal: lineTotal!, ...(item.kind === 'BUNDLE' ? { components: item.components.map(c => ({ name: c.name, quantity: c.quantity })) } : {}) }))
  const href = getWhatsAppCheckoutHref(items, pricing.effectivePricingType)
  const preparedAt = performance.now(), verifiedFingerprint = cartSourceFingerprint(verified.items), policyFingerprint = JSON.stringify(verified.verifiedPolicy)
  const physicalFingerprint = cartSourceFingerprint(Object.values(verified.physicalProducts).map(product => ({ ...product, quantity: 1 })))
  const isCurrent = () => { const state = useCartStore.getState(); return cartSelectionKey(state.items) === selection && cartSourceFingerprint(state.items) === verifiedFingerprint && JSON.stringify(state.verifiedPolicy) === policyFingerprint && cartSourceFingerprint(Object.values(state.physicalProducts).map(product => ({ ...product, quantity: 1 }))) === physicalFingerprint && !state.verification.reviewRequired && state.verification.status === 'success' && performance.now() - preparedAt < 15_000 && calculateCartPricing(state.items, state.verifiedPolicy, { products: state.physicalProducts, verified: true }).canQuote }
  return href ? { href, selection, pricing, isCurrent } : { reason: 'El contacto por WhatsApp no está configurado correctamente.' }
}
