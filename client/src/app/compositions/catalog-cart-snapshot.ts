import type { CatalogProductDetail } from '@/features/catalog'
import type { Bundle } from '@/features/catalog/schemas/bundle.schemas'
import type { ProductCommercial } from '@/features/catalog/components/ProductPrices'
import { copyCommercialReceipt } from '@/shared/commercial/commercial-clock'
import type { ProductCartSnapshot, AddCartItemInput } from '@/features/cart/types/cart.types'
export type CommerceProduct = Pick<CatalogProductDetail, 'unitType' | 'idProduct' | 'slug' | 'name' | 'priceSale' | 'priceWholesale' | 'imageUrl' | 'availabilityStatus' | 'stockAvailable'> & ProductCommercial
export function toCartSnapshot(product: CommerceProduct): ProductCartSnapshot {
  const { unitType, idProduct, slug, name, priceSale, priceWholesale, imageUrl, availabilityStatus, stockAvailable } = product
  const commercial = product.asOf || product.promotions || product.nextPriceChangeAt ? copyCommercialReceipt(product, { asOf: product.asOf, nextPriceChangeAt: product.nextPriceChangeAt, promotions: product.promotions }) : undefined
  return { kind: 'PRODUCT', unitType, idProduct, slug, name, priceSale, priceWholesale, imageUrl, availabilityStatus, stockAvailable, ...(commercial ? { commercial } : {}) }
}
export function toBundleCartSnapshot(bundle: Bundle): AddCartItemInput {
  const { asOf, nextPriceChangeAt } = bundle
  const snapshot = { ...bundle }
  return { ...snapshot, kind: 'BUNDLE', commercial: copyCommercialReceipt(bundle, { asOf, nextPriceChangeAt, endsAt: bundle.endsAt }) }
}
