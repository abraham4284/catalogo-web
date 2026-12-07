import type { Bundle } from '@/features/catalog/schemas/bundle.schemas'
import { AddToCartButton } from '@/features/cart'
import { trackAddToCart, trackContact } from '@/features/analytics'
import { bundleIsCurrent } from '@/features/catalog/utils/bundle-validity'
import { useCommercialTick } from '@/shared/commercial/useCommercial'
import { toBundleCartSnapshot } from './catalog-cart-snapshot'
import { CommercialInquiryLink } from '@/features/whatsapp/components/CommercialInquiryLink'
import { commercialInquiryMessage, type InquiryPrice } from '@/features/whatsapp/utils/whatsapp-commercial-inquiry'

export function BundleCommerceActions({ bundle }: { bundle: Bundle }) {
  useCommercialTick()
  const prices: InquiryPrice[] = []
  if (bundle.prices.retail.eligible && bundle.prices.retail.effectivePrice !== null) prices.push({ label: 'Minorista', amount: bundle.prices.retail.effectivePrice })
  if (bundle.prices.wholesale.eligible && bundle.prices.wholesale.effectivePrice !== null) prices.push({ label: 'Mayorista', amount: bundle.prices.wholesale.effectivePrice })
  const usable = bundleIsCurrent(bundle) && bundle.stockAvailable > 0 && prices.length > 0
  return <div className="space-y-2">
    {usable ? <AddToCartButton product={toBundleCartSnapshot(bundle)} onAdded={() => trackAddToCart({ idProduct: `bundle:${bundle.idBundle}`, name: bundle.name, price: prices[0].amount })} />
      : <CommercialInquiryLink message={commercialInquiryMessage(bundle.name, prices, bundle.components)} verify={() => bundleIsCurrent(bundle)} onContact={() => trackContact('bundle_inquiry', bundle)}>Consultar este combo por WhatsApp</CommercialInquiryLink>}
    <p className="text-xs leading-relaxed text-muted-foreground">{bundle.mode === 'AUTO_WHOLESALE' ? 'Podés combinarlo en el carrito. Requiere alcanzar y confirmar la condición mayorista.' : 'El carrito verifica el precio aplicable y la disponibilidad antes de continuar.'}</p>
  </div>
}
