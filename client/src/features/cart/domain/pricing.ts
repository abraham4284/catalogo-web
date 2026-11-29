import type { WholesalePolicy, PricingType } from '@/shared/types/pricing'
import { moneyLineCents, sumCents } from '@/shared/utils/money'
import { isWholesalePolicyValid } from '@/shared/utils/wholesale-policy'
import { productUnitTypeSchema } from '@/shared/schemas/product-unit'
import type { CartItem } from '../types/cart.types'

export function hasValidWholesalePrice(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function calculateCartPricing(items: readonly CartItem[], policy?: WholesalePolicy | null) {
  const allItemsHaveWholesalePrice = items.length > 0 && items.every(item => hasValidWholesalePrice(item.priceWholesale))
  const allUnitTypesKnown = items.length > 0 && items.every(item => productUnitTypeSchema.safeParse(item.unitType).success)
  const retailCents = sumCents(items.map(item => moneyLineCents(item.priceSale, item.quantity)))
  const candidateCents = sumCents(items.map(item => hasValidWholesalePrice(item.priceWholesale) ? moneyLineCents(item.priceWholesale, item.quantity) : 0))
  const quantity = items.reduce((sum, item) => sum + (item.unitType === 'UNIT' ? item.quantity : 0), 0)
  const quantityValid = Number.isSafeInteger(quantity) && quantity >= 0 && items.every(item => Number.isSafeInteger(item.quantity) && item.quantity > 0)
  const wholesaleCandidateQuantity = quantityValid ? quantity : 0
  const amountMode = policy?.wholesaleQualificationType === 'AMOUNT'
  const minimumCents = amountMode && policy?.wholesaleMinimumAmount != null ? moneyLineCents(policy.wholesaleMinimumAmount) : 0
  const policyValid = isWholesalePolicyValid(policy) && (!amountMode || (Number.isSafeInteger(minimumCents) && minimumCents > 0) || policy?.wholesaleEnabled === false)
  const wholesaleEnabled = policy?.wholesaleEnabled === true && policyValid
  const totalsValid = Number.isSafeInteger(retailCents) && retailCents >= 0
  const candidateValid = Number.isSafeInteger(candidateCents) && candidateCents >= 0
  const meetsCriterion = amountMode ? candidateCents >= minimumCents
    : allUnitTypesKnown && quantityValid && wholesaleCandidateQuantity >= (policy?.wholesaleMinimumQuantity ?? Infinity)
  const qualifies = wholesaleEnabled && allItemsHaveWholesalePrice && totalsValid && candidateValid && meetsCriterion
  const effectivePricingType: PricingType = qualifies ? 'WHOLESALE' : 'RETAIL'
  const lines = items.map(item => {
    const unitPrice = qualifies && hasValidWholesalePrice(item.priceWholesale) ? item.priceWholesale : item.priceSale
    const cents = moneyLineCents(unitPrice, item.quantity)
    return { item, unitPrice, lineTotal: Number.isSafeInteger(cents) ? cents / 100 : 0 }
  })
  const wholesaleCandidateAmount = candidateValid ? candidateCents / 100 : 0
  return {
    lines, effectivePricingType, allItemsHaveWholesalePrice, allUnitTypesKnown, wholesaleEnabled, policyValid, totalsValid, wholesaleCandidateValid: candidateValid, wholesaleQuantityValid: quantityValid,
    wholesaleQualificationType: policyValid ? policy?.wholesaleQualificationType ?? null : null,
    retailSubtotal: totalsValid ? retailCents / 100 : 0,
    wholesaleCandidateAmount,
    wholesaleCandidate: wholesaleCandidateAmount, // Compatibility: this alias always remains an amount.
    wholesaleCandidateQuantity,
    effectiveSubtotal: qualifies ? wholesaleCandidateAmount : totalsValid ? retailCents / 100 : 0,
    wholesaleAmountRemaining: wholesaleEnabled && amountMode && allItemsHaveWholesalePrice && candidateValid ? Math.max(minimumCents - candidateCents, 0) / 100 : 0,
    wholesaleQuantityRemaining: wholesaleEnabled && !amountMode && allItemsHaveWholesalePrice && allUnitTypesKnown && quantityValid ? Math.max((policy?.wholesaleMinimumQuantity ?? 0) - quantity, 0) : 0,
    wholesaleSavings: qualifies ? Math.max(retailCents - candidateCents, 0) / 100 : 0,
    wholesaleMinimumAmount: amountMode && wholesaleEnabled ? policy?.wholesaleMinimumAmount ?? null : null,
    wholesaleMinimumQuantity: !amountMode && wholesaleEnabled ? policy?.wholesaleMinimumQuantity ?? null : null,
  }
}
export type CartPricing = ReturnType<typeof calculateCartPricing>
