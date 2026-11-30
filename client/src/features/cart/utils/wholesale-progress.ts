import type { CartPricing } from '../domain/pricing'

type ProgressInput = Pick<CartPricing, 'wholesaleEnabled' | 'lines' | 'allItemsHaveWholesalePrice' | 'allUnitTypesKnown' | 'wholesaleQualificationType' | 'wholesaleCandidateAmount' | 'wholesaleMinimumAmount' | 'wholesaleCandidateQuantity' | 'wholesaleMinimumQuantity' | 'totalsValid' | 'wholesaleCandidateValid' | 'wholesaleQuantityValid'>

export function getWholesaleProgress(pricing: ProgressInput): number | undefined {
  if (!pricing.wholesaleEnabled || pricing.lines.length === 0 || !pricing.allItemsHaveWholesalePrice || !pricing.totalsValid || !pricing.wholesaleCandidateValid) return undefined
  const quantity = pricing.wholesaleQualificationType === 'QUANTITY'
  if (quantity && (!pricing.allUnitTypesKnown || !pricing.wholesaleQuantityValid)) return undefined
  const candidate = quantity ? pricing.wholesaleCandidateQuantity : pricing.wholesaleCandidateAmount
  const minimum = quantity ? pricing.wholesaleMinimumQuantity : pricing.wholesaleMinimumAmount
  if (minimum == null || !Number.isFinite(minimum) || minimum <= 0 || !Number.isFinite(candidate) || candidate < 0) return undefined
  return Math.min(candidate / minimum, 1) * 100
}
