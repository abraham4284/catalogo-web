import type { WholesalePolicy } from '../types/pricing'

export function isWholesalePolicyValid(policy?: WholesalePolicy | null): boolean {
  if (!policy) return false
  if (!policy.wholesaleEnabled) return policy.wholesaleEnabled === false
  if (policy.wholesaleQualificationType === 'AMOUNT') {
    return typeof policy.wholesaleMinimumAmount === 'number' && Number.isFinite(policy.wholesaleMinimumAmount) && policy.wholesaleMinimumAmount > 0
  }
  return policy.wholesaleQualificationType === 'QUANTITY' && typeof policy.wholesaleMinimumQuantity === 'number'
    && Number.isSafeInteger(policy.wholesaleMinimumQuantity) && policy.wholesaleMinimumQuantity > 0
}
