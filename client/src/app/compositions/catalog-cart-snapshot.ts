import type { CatalogProductDetail } from '@/features/catalog'
import type { AddCartItemInput } from '@/features/cart'

export type CommerceProduct = Pick<CatalogProductDetail, 'unitType' | 'idProduct' | 'slug' | 'name' | 'priceSale' | 'priceWholesale' | 'imageUrl' | 'availabilityStatus' | 'stockAvailable'>

export function toCartSnapshot(product: CommerceProduct): AddCartItemInput {
  const { unitType, idProduct, slug, name, priceSale, priceWholesale, imageUrl, availabilityStatus, stockAvailable } = product
  return { unitType, idProduct, slug, name, priceSale, priceWholesale, imageUrl, availabilityStatus, stockAvailable }
}
