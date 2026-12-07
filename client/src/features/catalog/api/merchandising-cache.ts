import { getCatalogProductBySlug } from './catalog.api'
import { FEATURED_HERO_PRODUCT_SLUG } from '../utils/merchandising'

// Commercial responses must be revalidated rather than reused from a price cache.
export function getFeaturedHeroProduct(signal: AbortSignal) {
  return getCatalogProductBySlug(FEATURED_HERO_PRODUCT_SLUG, signal)
}
