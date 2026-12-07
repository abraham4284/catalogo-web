import { PromotionDiscountBadge } from './ProductPromotionBadge'
import { formatCurrency } from '@/shared/utils/format-currency'
import { useCatalogPricing } from '../store/business.store'
import { activePromotion, commercialNow, isCommercialCurrent } from '@/shared/commercial/commercial-clock'
import { CommercialCountdown } from '@/shared/commercial/CommercialCountdown'
import { useCommercialTick } from '@/shared/commercial/useCommercial'
import type { CommercialSnapshot, Promotion } from '@/shared/commercial/commercial.schemas'

export type ProductCommercial = CommercialSnapshot & { promotions?: { retail: Promotion | null; wholesale: Promotion | null } | null }

export function ProductPrices({ priceSale, priceWholesale, variant = 'card', commercial = {} }: {
  priceSale: number; priceWholesale: number | null; variant?: 'card' | 'detail'; commercial?: ProductCommercial
}) {
  useCommercialTick(!!commercial.asOf)
  const policy = useCatalogPricing()
  const showWholesale = policy?.wholesaleEnabled === true
  const hasWholesale = showWholesale && priceWholesale !== null && Number.isFinite(priceWholesale) && priceWholesale > 0
  const retailLabel = variant === 'detail' ? 'Precio minorista' : 'Minorista'
  const wholesaleLabel = variant === 'detail' ? 'Precio mayorista' : 'Mayorista'
  const primaryClass = variant === 'detail' ? 'text-3xl font-semibold tracking-tight' : 'text-lg font-semibold tracking-tight sm:text-2xl'
  const retail = activePromotion(commercial.promotions?.retail, priceSale, commercial)
  const wholesale = hasWholesale ? activePromotion(commercial.promotions?.wholesale, priceWholesale, commercial) : null
  const combinedCountdown = retail?.showCountdown && wholesale?.showCountdown && retail.endsAt && retail.endsAt === wholesale.endsAt
  const price = (master: number, offer: Promotion | null, label: string) => variant === 'detail' ? <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
    <span>{formatCurrency(offer?.effectivePrice ?? master)}</span>
    {offer && <><span className="text-sm font-normal text-muted-foreground"><span className="sr-only">Precio original {label} </span><s>{formatCurrency(master)}</s></span><PromotionDiscountBadge offer={offer} label={label.replace(/^Precio /, '')} /></>}
  </span> : <>
    {offer && <span className="block text-xs font-normal text-muted-foreground"><span className="sr-only">Precio original {label} </span><s>{formatCurrency(master)}</s></span>}
    {formatCurrency(offer?.effectivePrice ?? master)}
    {offer && <span className="block text-xs font-medium text-primary">Oferta {label.replace(/^Precio /, '').toLowerCase()} · {offer.discountPercentage}% de descuento</span>}
  </>

  return <dl className={`space-y-2 ${variant === 'card' ? '[overflow-wrap:anywhere]' : 'break-words'} ${showWholesale ? 'min-h-24' : 'min-h-14'}`}>
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-muted-foreground">{hasWholesale ? wholesaleLabel : retailLabel}</dt>
      <dd className={primaryClass}>{hasWholesale ? price(priceWholesale, wholesale, wholesaleLabel) : price(priceSale, retail, retailLabel)}</dd>
    </div>
    {showWholesale && (hasWholesale ? <div className="flex flex-wrap items-baseline gap-x-1 text-sm text-muted-foreground">
      <dt>{retailLabel}</dt>
      <dd>{price(priceSale, retail, retailLabel)}</dd>
    </div> : <div className="text-sm text-muted-foreground"><dt className="sr-only">Modalidad de venta</dt><dd>Solo minorista</dd></div>)}
    {retail && !combinedCountdown && <div><dt className="sr-only">Vigencia minorista</dt><dd><CommercialCountdown snapshot={commercial} {...retail} label="Oferta minorista" variant={variant === 'detail' ? 'featured' : 'compact'} /></dd></div>}
    {wholesale && !combinedCountdown && <div><dt className="sr-only">Vigencia mayorista</dt><dd><CommercialCountdown snapshot={commercial} {...wholesale} label="Oferta mayorista" variant={variant === 'detail' ? 'featured' : 'compact'} /></dd></div>}
    {combinedCountdown && <div><dt className="sr-only">Vigencia de las ofertas</dt><dd><CommercialCountdown snapshot={commercial} {...retail} label="Oferta minorista y mayorista" variant={variant === 'detail' ? 'featured' : 'compact'} /></dd></div>}
    {commercial.asOf && !isCommercialCurrent(commercial, commercialNow(commercial)) && <div><dt className="sr-only">Estado del precio</dt><dd className="text-xs text-muted-foreground">Oferta no verificada. Consultá el precio vigente.</dd></div>}
  </dl>
}

// The global wholesale explanation belongs to the catalog, not individual SKUs.
export function WholesaleNotice({ inquiryHref }: { inquiryHref?: string }) {
  const policy = useCatalogPricing()
  if (!policy?.wholesaleEnabled) return null
  return <p className="text-sm leading-relaxed text-muted-foreground">
    ¿Querés acceder a precios mayoristas? Consultanos la condición mayorista vigente para tu compra.
    {inquiryHref && (
      <>{' '}<a href={inquiryHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2">Consultar condiciones →</a></>
    )}
  </p>
}
