import { useCallback, useEffect, useMemo } from 'react'
import { getCatalogBusiness, getCatalogProductBySlug } from '@/features/catalog'
import { getCatalogBundle } from '@/features/catalog/api/catalog.api'
import { useCartStore } from '@/features/cart'
import type { CartItem } from '@/features/cart'
import { useCommercialRefresh } from '@/shared/commercial/useCommercial'
import { revalidateCartSources } from './cart-catalog-revalidation'
export const cartSourcesApi = { product: getCatalogProductBySlug, bundle: getCatalogBundle, business: getCatalogBusiness }
export function useCartCatalogRevalidation(items: readonly CartItem[]) {
  const revision = useCartStore(state => state.commerceRevision)
  const attempt = useCartStore(state => state.attempt)
  const products = useCartStore(state => state.physicalProducts)
  const verification = useCartStore(state => state.verification)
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
  return { ...verification, retry }
}
