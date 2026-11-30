export type WholesaleQualificationType = 'AMOUNT' | 'QUANTITY'
export type WholesalePolicy = {
  wholesaleEnabled: boolean
  wholesaleQualificationType: WholesaleQualificationType
  wholesaleMinimumAmount: number | null
  wholesaleMinimumQuantity: number | null
}
export type PricingType = 'RETAIL' | 'WHOLESALE'
