import type { CommercialSnapshot, Promotion } from './commercial.schemas'

const receipts = new WeakMap<object, number>()
export function copyCommercialReceipt<T extends object>(source: object | undefined, target: T): T {
  const received = source && receipts.get(source)
  if (received !== undefined) receiveCommercialData(target, received)
  return target
}
export function receiveCommercialData<T>(value: T, received = performance.now()): T {
  if (value && typeof value === 'object') {
    receipts.set(value, received)
    for (const child of Object.values(value)) receiveCommercialData(child, received)
  }
  return value
}
export function commercialNow(snapshot: CommercialSnapshot, monotonic = performance.now()): number | undefined {
  const received = receipts.get(snapshot)
  const server = snapshot.asOf ? Date.parse(snapshot.asOf) : NaN
  return received !== undefined && Number.isFinite(server) ? server + Math.max(0, monotonic - received) : undefined
}
export function isWithinDates(now: number | undefined, startsAt: string | null, endsAt: string | null): boolean {
  return now !== undefined && (!startsAt || now >= Date.parse(startsAt)) && (!endsAt || now < Date.parse(endsAt))
}
export function isCommercialCurrent(snapshot: CommercialSnapshot, now = commercialNow(snapshot)): boolean {
  return now !== undefined && (!snapshot.nextPriceChangeAt || now < Date.parse(snapshot.nextPriceChangeAt))
}
export function activePromotion(promotion: Promotion | null | undefined, master: number | null, snapshot: CommercialSnapshot, now = commercialNow(snapshot)) {
  return master !== null && master > 0 && promotion?.originalPrice === master
    && isCommercialCurrent(snapshot, now) && isWithinDates(now, promotion.startsAt, promotion.endsAt) ? promotion : null
}
export function collectCommercialSnapshots(value: unknown): CommercialSnapshot[] {
  if (!value || typeof value !== 'object') return []
  const snapshots: CommercialSnapshot[] = []
  if ('asOf' in value && typeof value.asOf === 'string') snapshots.push(value as CommercialSnapshot)
  for (const child of Object.values(value)) snapshots.push(...collectCommercialSnapshots(child))
  return snapshots
}

// One document ticker, only while there are subscribers and the page is visible.
const listeners = new Set<() => void>()
let revision = 0
let timer: ReturnType<typeof setTimeout> | undefined
const deadlines = new Set<() => number | undefined>()
function notify() { revision++; listeners.forEach(listener => listener()) }
function schedule() {
  clearTimeout(timer)
  if (!listeners.size || document.visibilityState === 'hidden') return
  const remaining = [...deadlines].map(get => get()).filter((n): n is number => n !== undefined && n > 0)
  timer = setTimeout(() => { notify(); schedule() }, Math.min(1000, ...remaining))
}
function visibility() { notify(); schedule() }
export function subscribeCommercial(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) document.addEventListener('visibilitychange', visibility)
  schedule()
  return () => {
    listeners.delete(listener)
    if (!listeners.size) { clearTimeout(timer); document.removeEventListener('visibilitychange', visibility) }
  }
}
export function registerCommercialDeadline(get: () => number | undefined) {
  deadlines.add(get); schedule()
  return () => { deadlines.delete(get); schedule() }
}
export const commercialRevision = () => revision

export function countdownText(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000))
  return `${Math.floor(seconds / 86400)} días ${Math.floor(seconds / 3600) % 24} h ${Math.floor(seconds / 60) % 60} min ${seconds % 60} s`
}
