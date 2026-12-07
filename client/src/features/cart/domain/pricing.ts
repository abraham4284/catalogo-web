import type { WholesalePolicy, PricingType } from '@/shared/types/pricing'
import { CommercialDecimal as D, commercialLine, commercialMoney, commercialSum } from '@/shared/utils/commercial-money'
import { isWholesalePolicyValid } from '@/shared/utils/wholesale-policy'
import { activePromotion, commercialNow, isCommercialCurrent, isWithinDates } from '@/shared/commercial/commercial-clock'
import type { CartItem, ProductCartSnapshot, AddCartItemInput } from '../types/cart.types'
import { cartLineKey } from './cart-identity'
import { physicalDemand } from './physical-demand'

export function hasValidWholesalePrice(value: unknown): value is number { return typeof value === 'number' && Number.isFinite(value) && value > 0 }
const validPrice = (price: number | null | undefined): price is number => typeof price === 'number' && Number.isFinite(price) && price > 0
export type PricingContext = { products: Record<number, ProductCartSnapshot>; verified: boolean }
export function isCartSnapshotCurrent(item: CartItem | AddCartItemInput) {
  if (item.kind === 'BUNDLE') return !!item.commercial && isCommercialCurrent(item.commercial) && isWithinDates(commercialNow(item.commercial), item.startsAt, item.endsAt)
  if (!item.commercial?.asOf) return !item.commercial?.promotions?.retail && !item.commercial?.promotions?.wholesale
  if (!isCommercialCurrent(item.commercial)) return false
  const now = commercialNow(item.commercial)
  return [item.commercial.promotions?.retail, item.commercial.promotions?.wholesale].every(offer => !offer || isWithinDates(now, offer.startsAt, offer.endsAt))
}
export function calculateCartPricing(items: readonly CartItem[], policy?: WholesalePolicy | null, context?: PricingContext) {
  const warnings = new Set<string>(), blocking = new Set<string>()
  const verified = (context?.verified ?? true) && !items.some(item => item.pendingVerification)
  const products: Record<number, ProductCartSnapshot> = context?.products ?? Object.fromEntries(items.filter(item => item.kind !== 'BUNDLE').map(item => [item.idProduct, item]))
  let demand: ReturnType<typeof physicalDemand> = [], demandValid = true
  try { demand = physicalDemand(items) } catch { demandValid = false; blocking.add('Revisá las cantidades y la composición de la selección.') }
  const allPhysicalKnown = demandValid && demand.length > 0 && demand.every(row => !!products[row.idProduct])
  const allUnitTypesKnown = allPhysicalKnown && demand.every(row => ['UNIT', 'KG', 'GRAM', 'LITER', 'METER'].includes(products[row.idProduct].unitType ?? ''))
  const allItemsHaveWholesalePrice = allPhysicalKnown && demand.every(row => hasValidWholesalePrice(products[row.idProduct].priceWholesale))
  let candidate: number, units: number
  let candidateValid = allItemsHaveWholesalePrice
  try {
    candidate = commercialSum(demand.map(row => hasValidWholesalePrice(products[row.idProduct]?.priceWholesale) ? commercialLine(products[row.idProduct].priceWholesale!, row.quantity) : 0))
    units = demand.reduce((sum, row) => products[row.idProduct]?.unitType === 'UNIT' ? sum.plus(row.quantity) : sum, new D(0)).toNumber()
    if (!Number.isSafeInteger(units)) throw new Error('Cantidad fuera de rango.')
  } catch { candidateValid = false; candidate = 0; units = 0 }
  const amountMode = policy?.wholesaleQualificationType === 'AMOUNT'
  let policyValid = isWholesalePolicyValid(policy)
  try { if (policy?.wholesaleEnabled && amountMode && commercialMoney(policy.wholesaleMinimumAmount!) <= 0) policyValid = false } catch { policyValid = false }
  const wholesaleEnabled = policy?.wholesaleEnabled === true && policyValid
  const criterion = policyValid && (amountMode ? new D(candidate).gte(policy?.wholesaleMinimumAmount ?? Infinity) : units >= (policy?.wholesaleMinimumQuantity ?? Infinity))
  const lineWholesaleEligible = items.every(item => item.kind !== 'BUNDLE' || (item.prices.wholesale.eligible && hasValidWholesalePrice(item.prices.wholesale.effectivePrice)))
  const qualifies = verified && wholesaleEnabled && allUnitTypesKnown && allItemsHaveWholesalePrice && candidateValid && lineWholesaleEligible && criterion
  const effectivePricingType: PricingType = qualifies ? 'WHOLESALE' : 'RETAIL'
  const tier = qualifies ? 'wholesale' : 'retail'
  if (!verified || !allPhysicalKnown) blocking.add('Verificando productos, componentes y condiciones comerciales.')
  if (!policyValid) blocking.add('No pudimos verificar la condición comercial vigente.')
  if (!allUnitTypesKnown) blocking.add('No pudimos confirmar las unidades de todos los productos.')
  for (const row of demand) {
    const source = products[row.idProduct]
    if (source && !isCartSnapshotCurrent(source)) blocking.add(`${source.name}: fuente comercial vencida o no verificada.`)
    if (source && (source.availabilityStatus !== 'in_stock' || row.quantity > source.stockAvailable)) blocking.add(`${source.name}: la demanda conjunta supera la disponibilidad o requiere revisión.`)
  }
  const lines = items.map(item => {
    const key = cartLineKey(item), reasons: string[] = []
    let baseUnitPrice: number | null = null, unitPrice: number | null = null, lineTotal: number | null = null, savings = 0, promotionApplied = false
    const source = item.kind === 'BUNDLE' ? item : products[item.idProduct] ?? item
    if (!verified || !isCartSnapshotCurrent(source)) reasons.push('Precio o vigencia pendientes de verificación.')
    if (item.availabilityStatus !== 'in_stock' || item.stockAvailable < item.quantity) reasons.push('Disponibilidad insuficiente o producto por encargo.')
    if (item.kind === 'BUNDLE') {
      const price = item.prices[tier]
      if (price.eligible && hasValidWholesalePrice(price.effectivePrice)) baseUnitPrice = unitPrice = price.effectivePrice
      else reasons.push(tier === 'retail' && item.mode === 'AUTO_WHOLESALE' ? 'Requiere condición mayorista; combiná productos para alcanzar el requisito o consultanos.' : 'Este combo no tiene precio confirmado para la condición de esta propuesta.')
      if (price.reason === 'CUSTOMER_QUALIFICATION_REQUIRED') warnings.add('La condición mayorista es estimada y debe confirmarse por WhatsApp.')
      if (price.warnings?.includes('AUTO_RETAIL_ABOVE_WHOLESALE')) warnings.add('Un combo puede superar el precio mayorista de sus componentes por separado.')
      if (item.components.some(c => products[c.idProduct]?.unitType !== 'UNIT')) reasons.push('Cambió la unidad de un componente del combo; revisá su composición.')
      try { savings = commercialLine(price.savings ?? 0, item.quantity) } catch { reasons.push('El ahorro no puede representarse con seguridad.') }
    } else {
      baseUnitPrice = qualifies ? source.kind !== 'BUNDLE' ? source.priceWholesale : null : source.kind !== 'BUNDLE' ? source.priceSale : null
      const offer = source.kind !== 'BUNDLE' && source.commercial ? activePromotion(source.commercial.promotions?.[tier], baseUnitPrice, source.commercial) : null
      unitPrice = offer?.effectivePrice ?? baseUnitPrice
      promotionApplied = !!offer
      if (!validPrice(unitPrice)) reasons.push('Precio de producto no disponible.')
      if (source.kind !== 'BUNDLE' && source.commercial) {
        const retail = activePromotion(source.commercial.promotions?.retail, source.priceSale, source.commercial)?.effectivePrice ?? source.priceSale
        const wholesale = activePromotion(source.commercial.promotions?.wholesale, source.priceWholesale, source.commercial)?.effectivePrice ?? source.priceWholesale
        if (validPrice(retail) && validPrice(wholesale) && retail < wholesale) warnings.add('Hay un precio minorista menor al mayorista. Se conserva la condición de la propuesta; confirmalo por WhatsApp.')
      }
    }
    try {
      if (validPrice(unitPrice)) lineTotal = commercialLine(unitPrice, item.quantity)
      if (promotionApplied && baseUnitPrice !== null && lineTotal !== null) savings = commercialMoney(new D(commercialLine(baseUnitPrice, item.quantity)).minus(lineTotal))
    } catch { reasons.push('Importe o cantidad fuera del límite comercial.'); lineTotal = null }
    if (!verified || !allPhysicalKnown || !isCartSnapshotCurrent(source)) { unitPrice = null; lineTotal = null }
    reasons.forEach(reason => blocking.add(`${item.name}: ${reason}`))
    return { item, key, baseUnitPrice, unitPrice, lineTotal, promotionApplied, savings, reasons }
  })
  let effectiveSubtotal: number | null = null, retailSubtotal: number | null = null, wholesaleSavings = 0, totalSavings = 0
  const pricesComplete = lines.every(line => line.lineTotal !== null)
  try {
    if (pricesComplete && demandValid) effectiveSubtotal = commercialSum(lines.map(line => line.lineTotal!))
    retailSubtotal = commercialSum(items.map(item => {
      const price = item.kind === 'BUNDLE' ? item.prices.retail.eligible ? item.prices.retail.effectivePrice : null : products[item.idProduct]?.priceSale ?? item.priceSale
      if (!validPrice(price)) throw new Error('Sin precio minorista.')
      return commercialLine(price, item.quantity)
    }))
  } catch { /* A partial retail reference must not masquerade as a complete total. */ }
  try {
    totalSavings = commercialSum(lines.map(line => line.savings))
    if (qualifies && retailSubtotal !== null && effectiveSubtotal !== null) wholesaleSavings = commercialMoney(D.max(new D(retailSubtotal).minus(effectiveSubtotal), 0))
  } catch { blocking.add('El total supera el límite comercial.'); effectiveSubtotal = null }
  const totalsValid = effectiveSubtotal !== null && pricesComplete && demandValid
  if (!totalsValid && items.length) blocking.add('Propuesta pendiente: no hay un total completo verificable.')
  const canQuote = items.length > 0 && totalsValid && blocking.size === 0
  return {
    lines, demand, effectivePricingType, effectiveSubtotal, retailSubtotal, totalSavings, canQuote, warnings: [...warnings], blockingReasons: [...blocking],
    allPhysicalKnown, allItemsHaveWholesalePrice, allUnitTypesKnown, wholesaleEnabled, policyValid, totalsValid,
    wholesaleCandidateValid: candidateValid, wholesaleQuantityValid: demandValid && Number.isSafeInteger(units),
    wholesaleQualificationType: policyValid ? policy?.wholesaleQualificationType ?? null : null,
    wholesaleCandidate: candidate, wholesaleCandidateAmount: candidate, wholesaleCandidateQuantity: units,
    wholesaleAmountRemaining: wholesaleEnabled && amountMode && candidateValid ? commercialMoney(D.max(new D(policy!.wholesaleMinimumAmount!).minus(candidate), 0)) : 0,
    wholesaleQuantityRemaining: wholesaleEnabled && !amountMode && allUnitTypesKnown ? Math.max((policy?.wholesaleMinimumQuantity ?? 0) - units, 0) : 0,
    wholesaleMinimumAmount: amountMode && wholesaleEnabled ? policy?.wholesaleMinimumAmount ?? null : null,
    wholesaleMinimumQuantity: !amountMode && wholesaleEnabled ? policy?.wholesaleMinimumQuantity ?? null : null, wholesaleSavings,
  }
}
export type CartPricing = ReturnType<typeof calculateCartPricing>
