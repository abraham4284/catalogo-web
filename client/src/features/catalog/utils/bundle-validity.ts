import { commercialNow, isCommercialCurrent, isWithinDates } from '@/shared/commercial/commercial-clock'
import type { Bundle } from '../schemas/bundle.schemas'

export function bundleIsCurrent(bundle: Bundle) {
  return isCommercialCurrent(bundle) && isWithinDates(commercialNow(bundle), bundle.startsAt, bundle.endsAt)
}
