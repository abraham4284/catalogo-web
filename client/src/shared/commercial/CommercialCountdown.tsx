import { commercialNow, isWithinDates, countdownText } from './commercial-clock'
import { useCommercialTick } from './useCommercial'
import type { CommercialSnapshot } from './commercial.schemas'

export function CommercialCountdown({ snapshot, endsAt, startsAt = null, showCountdown, label }: {
  snapshot: CommercialSnapshot; endsAt: string | null; startsAt?: string | null; showCountdown: boolean; label: string
}) {
  useCommercialTick(showCountdown && !!endsAt)
  const now = commercialNow(snapshot)
  if (!showCountdown || !endsAt || !isWithinDates(now, startsAt, endsAt)) return null
  return <p className="min-h-8 text-xs leading-relaxed tabular-nums text-primary" role="timer" aria-live="off" aria-label={`${label}: tiempo restante`}>{label}: {countdownText(Date.parse(endsAt) - now!)}</p>
}
