import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ProductImage } from '@/shared/components/media/ProductImage'
import { bundleIsCurrent } from '../utils/bundle-validity'
import { useCommercialTick } from '@/shared/commercial/useCommercial'
import { CommercialCountdown } from '@/shared/commercial/CommercialCountdown'
import { formatCurrency } from '@/shared/utils/format-currency'
import { useCatalogPricing } from '../store/business.store'
import type { Bundle } from '../schemas/bundle.schemas'

export function BundlePrices({ bundle }: { bundle: Bundle }) {
  useCommercialTick()
  const policy = useCatalogPricing()
  if (!bundleIsCurrent(bundle)) return <p className="text-sm text-muted-foreground">Precio no verificado. Actualizá la consulta.</p>
  const tiers = [
    { key: 'wholesale' as const, label: 'Mayorista estimado', visible: policy?.wholesaleEnabled === true },
    { key: 'retail' as const, label: 'Minorista', visible: true },
  ].filter(tier => tier.visible && bundle.prices[tier.key].eligible && bundle.prices[tier.key].effectivePrice !== null)
  return <div className="space-y-3 [overflow-wrap:anywhere]">
    <dl className="space-y-3">{tiers.map((tier, i) => {
      const value = bundle.prices[tier.key]
      return <div key={tier.key}><dt className="text-xs text-muted-foreground">{tier.label}</dt><dd className={i === 0 ? 'text-xl font-semibold sm:text-2xl' : 'text-sm'}>{formatCurrency(value.effectivePrice!)}{value.savings !== null && <span className="block text-xs font-normal text-primary">Ahorro {tier.key === 'wholesale' ? 'mayorista' : 'minorista'}: {formatCurrency(value.savings)}</span>}</dd>
        {tier.key === 'wholesale' && <dd className="mt-1 text-xs text-muted-foreground">Requiere confirmar condición mayorista.</dd>}
        {value.warnings?.includes('AUTO_RETAIL_ABOVE_WHOLESALE') && <dd className="text-xs">El combo puede superar el precio mayorista de los componentes por separado.</dd>}
      </div>
    })}</dl>
    {!bundle.prices.retail.eligible && <p className="text-xs">Requiere condición mayorista; consultanos para confirmar si aplica a tu compra.</p>}
    {tiers.length === 0 && <p className="text-sm">Precio sujeto a confirmación de condiciones.</p>}
    <CommercialCountdown snapshot={bundle} {...bundle} label="Vigencia del combo" />
  </div>
}
export function BundleImage({ bundle, eager = false }: { bundle: Bundle; eager?: boolean }) {
  return <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-muted p-2">
    <ProductImage src={bundle.imageUrl} alt={`Combo ${bundle.name}`} loading={eager ? 'eager' : 'lazy'} fallbackLabel="Combo sin imagen" />
  </div>
}
export function BundleCard({ bundle, actions }: { bundle: Bundle; actions?: ReactNode }) {
  return <article className="h-full min-w-0 bg-card p-1">
    <Link to={`/combos/${bundle.slug}`} className="flex h-full min-w-0 flex-col gap-3 break-words focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">
      <BundleImage bundle={bundle} />
      <h3 className="line-clamp-2 min-h-11 text-sm font-semibold sm:text-base">{bundle.name}</h3>
      <p className="line-clamp-2 text-xs text-muted-foreground">{bundle.components.map(c => `${c.quantity} × ${c.name}`).join(' · ')}</p>
      <div className="mt-auto space-y-3"><p className="text-xs font-medium">{bundle.stockAvailable === 0 ? 'Agotado' : 'Disponibilidad estimada · a confirmar'}</p><BundlePrices bundle={bundle} /><span className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline">Ver combo →</span></div>
    </Link>
    {actions && <div className="pt-4">{actions}</div>}
  </article>
}
export function BundleGrid({ items, renderActions }: { items: Bundle[]; renderActions?: (bundle: Bundle) => ReactNode }) {
  return <ul className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-8 sm:gap-6 md:grid-cols-3 xl:grid-cols-4">{items.map(bundle => <li key={bundle.idBundle} className="min-w-0"><BundleCard bundle={bundle} actions={renderActions?.(bundle)} /></li>)}</ul>
}
