import { CommercialDecimal } from '@/shared/utils/commercial-money'
import { bundleIsCurrent } from './bundle-validity'
import type { Bundle } from '../schemas/bundle.schemas'

// Backend savings compare the two effective tiers. Tier savings are a different reference.
export function getBundleCommercialSavings(bundle: Bundle, wholesaleEnabled: boolean) {
  const savings = bundle.commercialSavings, { retail, wholesale } = bundle.prices
  if (!wholesaleEnabled || !savings || !bundleIsCurrent(bundle) || !retail.eligible || !wholesale.eligible
    || retail.effectivePrice === null || wholesale.effectivePrice === null
    || wholesale.effectivePrice >= retail.effectivePrice || savings.amount <= 0 || savings.amount >= retail.effectivePrice
    || !Number.isFinite(savings.amount) || !Number.isFinite(savings.percentage) || savings.percentage <= 0 || savings.percentage > 100) return null
  const percentage = new CommercialDecimal(savings.percentage).toDecimalPlaces(0).toNumber()
  return percentage > 0 ? { amount: savings.amount, percentage } : null
}
