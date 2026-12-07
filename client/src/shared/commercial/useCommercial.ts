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
    let away = document.visibilityState === 'hidden', lastRefresh = performance.now(), timer: ReturnType<typeof setTimeout> | undefined
    const leave = () => { away = true }
    const revalidate = () => {
      if (document.visibilityState === 'hidden') { leave(); return }
      if (!away) return
      away = false
      if (performance.now() - lastRefresh < 60_000 && !expired) return
      clearTimeout(timer)
      timer = setTimeout(() => { lastRefresh = performance.now(); refresh() }, 80)
    }
    const force = () => { if (document.visibilityState !== 'hidden') { clearTimeout(timer); lastRefresh = performance.now(); refresh() } }
    window.addEventListener('blur', leave)
    window.addEventListener('focus', revalidate)
    window.addEventListener('commercial-revalidate', force)
    document.addEventListener('visibilitychange', revalidate)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('blur', leave)
      window.removeEventListener('focus', revalidate)
      window.removeEventListener('commercial-revalidate', force)
      document.removeEventListener('visibilitychange', revalidate)
    }
  }, [refresh, expired])
}
