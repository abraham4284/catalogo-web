import { showCartIntroduction } from './cart-add-feedback'
import { activePromotion } from '@/shared/commercial/commercial-clock'
import { useCommercialTick } from '@/shared/commercial/useCommercial'
import type { ProductCommercial } from '@/features/catalog/components/ProductPrices'
import { trackAddToCart, trackContact } from '@/features/analytics'
import { useEffect } from 'react'
import { AddToCartButton, useCartStore } from '@/features/cart'
import { ProductInquiryLink } from '@/features/whatsapp'

import { toCartSnapshot, type CommerceProduct } from './catalog-cart-snapshot'

export function ProductCommerceActions({ product }: { product: CommerceProduct & ProductCommercial }) {
  useCommercialTick(!!product.asOf)
  const retailOffer = activePromotion(product.promotions?.retail, product.priceSale, product)
  const contactPrice = retailOffer?.effectivePrice ?? product.priceSale
  const { idProduct, slug, name, availabilityStatus } = product
  const reconcileItem = useCartStore((state) => state.reconcileItem)
  useEffect(() => {
    reconcileItem(toCartSnapshot(product))
  }, [reconcileItem, product])

  const snapshot = toCartSnapshot(product)
  return (
    <div className="space-y-3">
      {snapshot.availabilityStatus === 'in_stock' && <AddToCartButton onAddedFeedback={showCartIntroduction} onAdded={() => trackAddToCart({ idProduct, name, price: contactPrice })} product={snapshot} />}
      <ProductInquiryLink onContact={() => trackContact('product_inquiry', product)} product={{ name, price: contactPrice, availabilityStatus, slug }} />
    </div>
  )
}
