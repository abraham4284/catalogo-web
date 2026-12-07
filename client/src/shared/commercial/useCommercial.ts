import { useEffect, useRef, useSyncExternalStore } from 'react'
import { collectCommercialSnapshots, commercialNow, commercialRevision, registerCommercialDeadline, subscribeCommercial } from './commercial-clock'
import type { CommercialSnapshot } from './commercial.schemas'

const noSubscribe = () => () => {}
export function useCommercialTick(enabled = true) {
  useSyncExternalStore(enabled ? subscribeCommercial : noSubscribe, commercialRevision, () => 0)
}
function boundaries(snapshot: CommercialSnapshot): string[] {
  const value = snapshot as CommercialSnapshot & { endsAt?: string | null; promotions?: { retail?: { endsAt: string | null } | null; wholesale?: { endsAt: string | null } | null } | null }
  return [value.nextPriceChangeAt, value.endsAt, value.promotions?.retail?.endsAt, value.promotions?.wholesale?.endsAt].filter((d): d is string => !!d)
}
export function useCommercialRefresh(data: unknown, refresh: () => void) {
  const snapshots = collectCommercialSnapshots(data)
  useCommercialTick(snapshots.length > 0)
  const seen = useRef(new Set<string>())
  const expired = snapshots.flatMap(snapshot => {
    const now = commercialNow(snapshot)
    return now === undefined ? [] : boundaries(snapshot).filter(date => now >= Date.parse(date))
  }).sort().join('|')
  useEffect(() => {
    if (expired && !seen.current.has(expired)) { seen.current.add(expired); refresh() }
  }, [expired, refresh])
  useEffect(() => {
    const getRemaining = () => {
      const values = collectCommercialSnapshots(data).flatMap(snapshot => {
        const now = commercialNow(snapshot)
        return now === undefined ? [] : boundaries(snapshot).map(date => Date.parse(date) - now).filter(ms => ms > 0)
      })
      return values.length ? Math.min(...values) : undefined
    }
    return registerCommercialDeadline(getRemaining)
  }, [data])
  useEffect(() => {
    const revalidate = () => { if (document.visibilityState !== 'hidden') refresh() }
    window.addEventListener('focus', revalidate)
    window.addEventListener('commercial-revalidate', revalidate)
    document.addEventListener('visibilitychange', revalidate)
    return () => {
      window.removeEventListener('focus', revalidate)
      window.removeEventListener('commercial-revalidate', revalidate)
      document.removeEventListener('visibilitychange', revalidate)
    }
  }, [refresh])
}
