import { CommercialDecimal as D } from '@/shared/utils/commercial-money'
import type { Promotion } from '@/shared/commercial/commercial.schemas'
import { activePromotion } from '@/shared/commercial/commercial-clock'
import { useCommercialTick } from '@/shared/commercial/useCommercial'
import { useCatalogPricing } from '../store/business.store'
import type { CatalogProductListItem } from '../types/catalog.types'

function consistent(offer: Promotion | null) {
  if (!offer) return null
  const expected = new D(offer.originalPrice).minus(offer.effectivePrice).div(offer.originalPrice).mul(100)
  return expected.minus(offer.discountPercentage).abs().lte('0.01') ? offer : null
}
export function PromotionDiscountBadge({ offer, label }: { offer: Promotion; label: string }) {
  if (!consistent(offer)) return null
  return <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-extrabold leading-tight tracking-wide text-primary-foreground shadow-sm">−{offer.discountPercentage} % <span className="text-[10px] font-bold uppercase">{label}</span></span>
}
export function ProductPromotionBadge({ product }: { product: Pick<CatalogProductListItem, 'priceSale' | 'priceWholesale' | 'promotions' | 'asOf' | 'nextPriceChangeAt'> }) {
  useCommercialTick(!!product.asOf)
  const policy = useCatalogPricing()
  const retail = consistent(activePromotion(product.promotions?.retail, product.priceSale, product))
  const wholesale = policy?.wholesaleEnabled ? consistent(activePromotion(product.promotions?.wholesale, product.priceWholesale, product)) : null
  if (!retail && !wholesale) return null
  return <span className="pointer-events-none absolute left-2 top-2 z-10 max-w-[calc(100%-1rem)] sm:left-4 sm:top-4">{retail && wholesale ? <span className="inline-flex rounded-full bg-primary px-3 py-1.5 text-xs font-extrabold tracking-wide text-primary-foreground shadow-sm">OFERTAS</span> : <PromotionDiscountBadge offer={(wholesale ?? retail)!} label={wholesale ? 'Mayorista' : 'Minorista'} />}</span>
}
