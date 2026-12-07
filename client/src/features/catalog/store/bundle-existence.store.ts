import { create } from 'zustand'
import { getCatalogBundles } from '../api/catalog.api'

// Navigation retains existence only, never prices or commercial snapshots.
export const useBundleExistence = create<{ exists: boolean; status: 'unknown' | 'success' | 'error' }>(() => ({ exists: true, status: 'unknown' }))
export function recordBundleExistence(totalRecords: number) {
  useBundleExistence.setState({ exists: totalRecords > 0, status: 'success' })
}
let pending: Promise<void> | undefined
let controller: AbortController | undefined
let users = 0
export function observeBundleExistence() {
  users++
  if (!pending && useBundleExistence.getState().status !== 'success') {
    controller = new AbortController()
    const signal = controller.signal
    pending = getCatalogBundles({ page: 1, limit: 1, search: '' }, signal).then(data => {
      if (!signal.aborted) recordBundleExistence(data.pagination.totalRecords)
    }).catch(() => { if (!signal.aborted) useBundleExistence.setState({ status: 'error' }) })
      .finally(() => { pending = undefined })
  }
  return () => {
    users--
    // StrictMode's synchronous remount can reuse the same request.
    queueMicrotask(() => { if (!users) controller?.abort() })
  }
}
