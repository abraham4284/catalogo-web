import { getBundleCommercialSavings } from '../utils/bundle-commercial-savings'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ProductImage } from '@/shared/components/media/ProductImage'
import { bundleIsCurrent } from '../utils/bundle-validity'
import { useCommercialTick } from '@/shared/commercial/useCommercial'
import { CommercialCountdown } from '@/shared/commercial/CommercialCountdown'
import { formatCurrency } from '@/shared/utils/format-currency'
import { useCatalogPricing } from '../store/business.store'
import type { Bundle } from '../schemas/bundle.schemas'

export function BundlePrices({ bundle, detail = false }: { bundle: Bundle; detail?: boolean }) {
  useCommercialTick()
  const policy = useCatalogPricing()
  if (!bundleIsCurrent(bundle)) return <p className="text-sm text-muted-foreground">Actualizando precio vigente…</p>
  const tiers = [
    { key: 'wholesale' as const, label: 'Precio mayorista', visible: policy?.wholesaleEnabled === true },
    { key: 'retail' as const, label: 'Precio minorista', visible: true },
  ].filter(tier => tier.visible && bundle.prices[tier.key].eligible && bundle.prices[tier.key].effectivePrice !== null)
  const savings = getBundleCommercialSavings(bundle, policy?.wholesaleEnabled === true)
  return <div className="space-y-2">
    <dl className="space-y-2">{tiers.map((tier, i) => {
      const value = bundle.prices[tier.key]
      return <div key={tier.key}><dt className="text-xs text-muted-foreground">{tier.label}</dt><dd className={i === 0 ? 'text-lg font-semibold tracking-tight sm:text-2xl' : 'text-sm'}>{formatCurrency(value.effectivePrice!)}</dd>
      </div>
    })}</dl>
    {savings && <div className="space-y-1"><span className="inline-flex rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-primary">AHORRÁ {savings.percentage}%</span>{detail && <p className="text-sm text-primary">Ahorrás {formatCurrency(savings.amount)} comprando por mayor</p>}</div>}
    {(!bundle.prices.retail.eligible || tiers.some(t => t.key === 'wholesale')) && <p className="text-xs text-muted-foreground">{!bundle.prices.retail.eligible ? 'Solo mayoristas' : 'Precio mayorista sujeto a condición'}</p>}
    {tiers.length === 0 && <p className="text-sm">Consultá las condiciones de este combo.</p>}
    {detail && bundle.prices.wholesale.warnings?.includes('AUTO_RETAIL_ABOVE_WHOLESALE') && <p className="text-xs">El combo puede superar el precio mayorista de sus productos por separado.</p>}
    <CommercialCountdown snapshot={bundle} {...bundle} label="Vigencia del combo" variant={detail ? 'featured' : 'compact'} />
  </div>
}
export function BundleImage({ bundle, eager = false }: { bundle: Bundle; eager?: boolean }) {
  return <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-muted p-2">
    <ProductImage src={bundle.imageUrl} alt={bundle.name} loading={eager ? 'eager' : 'lazy'} fallbackLabel="Combo sin imagen" />
  </div>
}
export function BundleCard({ bundle, actions }: { bundle: Bundle; actions?: ReactNode }) {
  const count = bundle.components.reduce((sum, c) => sum + c.quantity, 0)
  return <article className="min-w-0 space-y-3 rounded-xl border border-border/60 bg-card p-2 shadow-sm sm:p-3">
    <Link to={`/combos/${bundle.slug}`} className="block space-y-3 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">
      <BundleImage bundle={bundle} />
      <h3 className="line-clamp-2 text-sm font-semibold sm:text-base">{bundle.name}</h3>
    </Link>
    <p className="text-xs text-muted-foreground">Incluye {count} {count === 1 ? 'artículo' : 'artículos'}</p>
    {bundle.stockAvailable === 0 && <p className="text-xs font-semibold">Agotado</p>}
    <BundlePrices bundle={bundle} />
    {actions && <div className="[&_button]:w-full [&_a]:w-full [&_button]:min-h-11 [&_a]:min-h-11 [&_button]:px-2 [&_a]:px-2 [&_button]:text-sm [&_a]:text-sm">{actions}</div>}
    <Link to={`/combos/${bundle.slug}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline focus-visible:outline-2 focus-visible:outline-ring">Ver detalles</Link>
  </article>
}
export function BundleGrid({ items, renderActions }: { items: Bundle[]; renderActions?: (bundle: Bundle) => ReactNode }) {
  return <ul className="grid min-w-0 grid-cols-2 items-start gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">{items.map(bundle => <li key={bundle.idBundle} className="min-w-0"><BundleCard bundle={bundle} actions={renderActions?.(bundle)} /></li>)}</ul>
}
