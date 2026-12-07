import { activePromotion, isCommercialCurrent } from '@/shared/commercial/commercial-clock'
import { useCommercialTick } from '@/shared/commercial/useCommercial'
import { useCatalogPricing } from '@/features/catalog'
import type { ProductCommercial } from '@/features/catalog/components/ProductPrices'
import type { InquiryPrice } from '@/features/whatsapp/utils/whatsapp-commercial-inquiry'

export function useProductOffers(product: ProductCommercial & { priceSale: number; priceWholesale: number | null }) {
  useCommercialTick(!!product.asOf)
  const policy = useCatalogPricing()
  const retail = activePromotion(product.promotions?.retail, product.priceSale, product)
  const wholesale = policy?.wholesaleEnabled ? activePromotion(product.promotions?.wholesale, product.priceWholesale, product) : null
  const prices: InquiryPrice[] = []
  if (retail) prices.push({ label: 'Minorista', amount: retail.effectivePrice })
  if (wholesale) prices.push({ label: 'Mayorista', amount: wholesale.effectivePrice })
  const needsConfirmation = !!product.promotions?.retail || (policy?.wholesaleEnabled === true && !!product.promotions?.wholesale)
    || (!!product.asOf && !isCommercialCurrent(product))
  const verify = () => prices.length > 0 && prices.every(price => {
    const offer = price.label === 'Minorista'
      ? activePromotion(product.promotions?.retail, product.priceSale, product)
      : activePromotion(product.promotions?.wholesale, product.priceWholesale, product)
    return offer?.effectivePrice === price.amount
  })
  return { prices, needsConfirmation, verify }
}
