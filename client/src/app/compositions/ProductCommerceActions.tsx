import { useProductOffers } from './useProductOffers'
import { ProductOfferInquiry } from './ProductOfferInquiry'
import type { ProductCommercial } from '@/features/catalog/components/ProductPrices'
import { trackAddToCart, trackContact } from '@/features/analytics'
import { useEffect } from 'react'
import { AddToCartButton, useCartStore } from '@/features/cart'
import { ProductInquiryLink } from '@/features/whatsapp'

import { toCartSnapshot, type CommerceProduct } from './catalog-cart-snapshot'

export function ProductCommerceActions({ product }: { product: CommerceProduct & ProductCommercial }) {
  const { unitType, idProduct, slug, name, priceSale, priceWholesale, imageUrl, availabilityStatus, stockAvailable } = product
  const reconcileItem = useCartStore((state) => state.reconcileItem)
  useEffect(() => {
    reconcileItem(toCartSnapshot({ unitType, idProduct, slug, name, priceSale, priceWholesale, imageUrl, availabilityStatus, stockAvailable }))
  }, [reconcileItem, unitType, idProduct, slug, name, priceSale, priceWholesale, imageUrl, availabilityStatus, stockAvailable])

  const offers = useProductOffers(product)
  if (offers.needsConfirmation) return <ProductOfferInquiry name={name} prices={offers.prices} verify={offers.verify} />
  const snapshot = toCartSnapshot(product)
  return (
    <div className="space-y-3">
      {snapshot.availabilityStatus === 'in_stock' && <AddToCartButton onAdded={() => trackAddToCart({ idProduct, name, price: priceSale })} product={snapshot} />}
      <ProductInquiryLink onContact={() => trackContact('product_inquiry', product)} product={{ name, price: priceSale, availabilityStatus, slug }} />
    </div>
  )
}
