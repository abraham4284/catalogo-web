import { commercialNow, isWithinDates, countdownText } from './commercial-clock'
import { useCommercialTick } from './useCommercial'
import type { CommercialSnapshot } from './commercial.schemas'

export function CommercialCountdown({ snapshot, endsAt, startsAt = null, showCountdown, label, variant = 'compact' }: {
  snapshot: CommercialSnapshot; endsAt: string | null; startsAt?: string | null; showCountdown: boolean; label: string; variant?: 'compact' | 'featured'
}) {
  useCommercialTick(showCountdown && !!endsAt)
  const now = commercialNow(snapshot)
  if (!showCountdown || !endsAt || !isWithinDates(now, startsAt, endsAt)) return null
  const remaining = Date.parse(endsAt) - now!
  if (variant === 'compact') return <p className="text-xs leading-relaxed tabular-nums text-primary" role="timer" aria-live="off" aria-label={`${label}: tiempo restante`}>{label}: {countdownText(remaining)}</p>
  const seconds = Math.max(0, Math.ceil(remaining / 1000))
  const parts = [[Math.floor(seconds / 86400), 'días'], [Math.floor(seconds / 3600) % 24, 'h'], [Math.floor(seconds / 60) % 60, 'min'], [seconds % 60, 's']] as const
  const visibleParts = parts.filter(([n, unit]) => unit !== 'días' || n > 0)
  return <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-2xl border border-primary/25 bg-accent/50 px-4 py-4 shadow-sm">
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></svg></span>
      <div className="min-w-0"><p className="text-xs font-extrabold tracking-wide text-primary">{label.startsWith('Oferta') ? '¡OFERTA LIMITADA!' : 'VIGENCIA DEL COMBO'}</p><p className="mt-1 text-xs font-medium text-foreground">{label}</p></div>
    </div>
    <div role="timer" aria-live="off" aria-label={`${label}: ${countdownText(remaining)}`} className="flex shrink-0 items-start gap-1.5">
      {visibleParts.map(([n, unit], i) => <span key={unit} className="contents" aria-hidden="true">
        {i > 0 && <span className="pt-2 font-bold text-primary/70">:</span>}
        <span className="text-center"><span className="flex h-10 min-w-10 items-center justify-center rounded-xl bg-primary px-2 text-base font-extrabold tabular-nums text-primary-foreground shadow-sm">{String(n).padStart(2, '0')}</span><span className="mt-1.5 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{unit}</span></span>
      </span>)}
    </div>
  </div>
}
