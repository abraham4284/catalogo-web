import { useCallback, useEffect, useMemo } from 'react'
import { getCatalogBusiness, getCatalogProductBySlug } from '@/features/catalog'
import { getCatalogBundle } from '@/features/catalog/api/catalog.api'
import { useCartStore } from '@/features/cart'
import type { CartItem } from '@/features/cart'
import { useCommercialRefresh } from '@/shared/commercial/useCommercial'
import { CART_VERIFICATION_WINDOW } from './prepare-cart-whatsapp'
import { revalidateCartSources } from './cart-catalog-revalidation'
export const cartSourcesApi = { product: getCatalogProductBySlug, bundle: getCatalogBundle, business: getCatalogBusiness }
export function useCartCatalogRevalidation(items: readonly CartItem[], cartVisible = false) {
  const revision = useCartStore(state => state.commerceRevision)
  const attempt = useCartStore(state => state.attempt)
  const products = useCartStore(state => state.physicalProducts)
  const verification = useCartStore(state => state.verification)
  const verifiedAt = useCartStore(state => state.verifiedAt)
  const selectionRevision = useCartStore(state => state.selectionRevision)
  const verifiedSelection = useCartStore(state => state.verifiedSelectionRevision)
  const retry = useCallback(() => useCartStore.getState().retry(), [])
  const data = useMemo(() => ({ items, products }), [items, products])
  useCommercialRefresh(data, retry)
  useEffect(() => {
    const current = useCartStore.getState()
    if (!current.items.length) return
    const controller = new AbortController()
    revalidateCartSources(current.items, cartSourcesApi, controller.signal).then(result => {
      if (result && !controller.signal.aborted) useCartStore.getState().applyVerification(revision, result)
    }).catch(() => {
      if (!controller.signal.aborted) useCartStore.getState().applyVerification(revision, { snapshots: [], products: {}, policy: null, failedKeys: ['NETWORK'] })
    })
    return () => controller.abort()
  }, [revision, attempt])
  useEffect(() => {
    if (!cartVisible || !items.length || verification.status !== 'success') return
    // Quantity bursts coalesce; no request on each individual button press.
    const delay = selectionRevision !== verifiedSelection ? 300 : Math.max(0, CART_VERIFICATION_WINDOW - (performance.now() - verifiedAt))
    const timer = setTimeout(() => { if (document.visibilityState !== 'hidden') retry() }, delay)
    return () => clearTimeout(timer)
  }, [cartVisible, items.length, selectionRevision, verifiedSelection, verifiedAt, verification.status, retry])
  return { ...verification, retry }
}
