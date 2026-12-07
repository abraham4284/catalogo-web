import { useCartStore, calculateCartPricing } from '@/features/cart'
import { useCommercialTick } from '@/shared/commercial/useCommercial'
export function useStorefrontPricing() {
  const items = useCartStore(state => state.items)
  const products = useCartStore(state => state.physicalProducts)
  const policy = useCartStore(state => state.verifiedPolicy)
  const status = useCartStore(state => state.verification.status)
  useCommercialTick(items.length > 0)
  return calculateCartPricing(items, policy, { products, verified: status === 'success' })
}
