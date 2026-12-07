import { commercialInquiryMessage, type InquiryPrice } from '@/features/whatsapp/utils/whatsapp-commercial-inquiry'
import { CommercialInquiryLink } from '@/features/whatsapp/components/CommercialInquiryLink'

export function ProductOfferInquiry({ name, prices, verify }: { name: string; prices: InquiryPrice[]; verify: () => boolean }) {
  return <div className="space-y-2">
    {prices.length ? <CommercialInquiryLink message={commercialInquiryMessage(name, prices)} verify={verify}>Consultar oferta por WhatsApp</CommercialInquiryLink>
      : <><p className="text-sm">Oferta no verificada. Confirmá el precio vigente antes de continuar.</p><button type="button" className="min-h-11 underline" onClick={() => window.dispatchEvent(new Event('commercial-revalidate'))}>Actualizar precio</button></>}
    <p className="text-xs leading-relaxed text-muted-foreground">Precio y disponibilidad sujetos a confirmación. Esta oferta se consulta por WhatsApp; el carrito conserva los precios de catálogo.</p>
  </div>
}
