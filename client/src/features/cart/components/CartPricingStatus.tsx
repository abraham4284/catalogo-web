import type { CartPricing } from '../domain/pricing'
import { formatCurrency } from '@/shared/utils/format-currency'
import { getWholesaleProgress } from '../utils/wholesale-progress'

export function CartPricingLabel({ pricingType }: { pricingType: CartPricing['effectivePricingType'] }) {
  return <p className="text-sm font-medium">{pricingType === 'WHOLESALE' ? 'Condición mayorista estimada' : 'Propuesta minorista'}</p>
}

export function CartPricingStatus({ pricing, variant = 'full' }: { pricing: CartPricing; variant?: 'full' | 'compact' }) {
  if (!pricing.wholesaleEnabled || pricing.lines.length === 0) return null
  const wholesale = pricing.effectivePricingType === 'WHOLESALE'
  const progress = getWholesaleProgress(pricing)
  const quantity = pricing.wholesaleQualificationType === 'QUANTITY'
  const candidate = quantity ? pricing.wholesaleCandidateQuantity : pricing.wholesaleCandidateAmount
  const minimum = quantity ? pricing.wholesaleMinimumQuantity : pricing.wholesaleMinimumAmount
  const progressLabel = quantity ? `${candidate} / ${minimum} unidades` : `${formatCurrency(candidate)} / ${formatCurrency(minimum ?? 0)}`
  const remaining = pricing.wholesaleQuantityRemaining
  const missingLabel = quantity ? `${remaining === 1 ? 'Te falta' : 'Te faltan'} ${remaining} ${remaining === 1 ? 'unidad' : 'unidades'}` : `Te faltan ${formatCurrency(pricing.wholesaleAmountRemaining)}`

  if (!pricing.allItemsHaveWholesalePrice) {
    return <p className="border-t pt-4 text-sm leading-relaxed">Este carrito incluye productos que solo tienen precio minorista.</p>
  }

  if (quantity && !pricing.allUnitTypesKnown) return <p className="border-t pt-4 text-sm">No pudimos confirmar las unidades que califican para mayorista. Por ahora aplicamos precios minoristas.</p>

  if (progress === undefined) return <p className="border-t pt-4 text-sm">No pudimos calcular el progreso mayorista con los datos actuales.</p>

  return <div className={`space-y-3 text-sm leading-relaxed ${wholesale ? '' : 'border-t pt-4'}`}>
    {wholesale ? <>{pricing.retailSubtotal !== null && pricing.wholesaleSavings > 0 ? <p>Ahorrás {formatCurrency(pricing.wholesaleSavings)} frente a los precios minoristas de referencia.</p> : pricing.totalSavings > 0 ? <p>Ahorro informado en ofertas y combos: {formatCurrency(pricing.totalSavings)}</p> : null}</> : <>
      {variant === 'full' && <h3 className="font-medium">Acceso mayorista</h3>}
      {progress !== undefined && <div className="space-y-1">
        <p className="text-muted-foreground">Progreso mayorista</p>
        <p className="font-medium tabular-nums">{progressLabel}</p>
      </div>}
    </>}
    {progress !== undefined && <div
      role="progressbar"
      aria-label="Progreso hacia el precio mayorista"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      aria-valuetext={wholesale ? 'Mínimo mayorista alcanzado' : quantity ? `${candidate} de ${minimum} unidades` : `${formatCurrency(candidate)} de ${formatCurrency(minimum ?? 0)} en valor mayorista`}
      className="h-2 overflow-hidden rounded-full bg-muted"
    >
      <div className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-200" style={{ width: `${progress}%` }} />
    </div>}
    {!wholesale && <>
      <p>{missingLabel} {variant === 'compact' ? 'para mayorista.' : 'para acceder a precios mayoristas.'}</p>
      <p className="text-sm text-muted-foreground">{quantity ? 'Cuentan unidades físicas: productos sueltos y componentes de combos vendidos por unidad.' : variant === 'compact' ? 'Calculado con precios mayoristas.' : 'El progreso usa los precios maestros mayoristas de todos los productos físicos, incluidos los componentes de combos.'}</p>
    </>}
  </div>
}
