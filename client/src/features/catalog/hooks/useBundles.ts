import { useCallback, useEffect, useState } from 'react'
import { recordBundleExistence } from '../store/bundle-existence.store'
import { useCommercialRefresh } from '@/shared/commercial/useCommercial'
import { getCatalogBundle, getCatalogBundles } from '../api/catalog.api'
import { CatalogError } from '../api/catalog.error'
import type { CatalogRequestState } from '../types/catalog-request.types'

function useBundleResource<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [result, setResult] = useState<{ key: string; state: CatalogRequestState<T> }>({ key: '', state: { status: 'loading' } })
  const [attempt, setAttempt] = useState(0)
  const [settledAttempt, setSettledAttempt] = useState(0)
  const retry = useCallback(() => setAttempt(n => n + 1), [])
  const [refreshError, setRefreshError] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(data => {
      if (!controller.signal.aborted) { setSettledAttempt(attempt); setRefreshError(false); setResult({ key, state: { status: 'success', data } }) }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setSettledAttempt(attempt)
        setRefreshError(true)
        setResult(previous => previous.key === key && previous.state.status === 'success' && !(error instanceof CatalogError && error.statusCode === 404) ? previous : { key, state: {
        status: 'error', message: 'No pudimos verificar los combos. Reintentá para consultar precios vigentes.',
        ...(error instanceof CatalogError && error.statusCode === 404 ? { reason: 'not-found' as const } : {}),
      } })
      }
    })
    return () => controller.abort()
  }, [key, load, attempt])
  const state: CatalogRequestState<T> = result.key === key ? result.state : { status: 'loading' }
  useCommercialRefresh(state.status === 'success' ? state.data : undefined, retry)
  return { ...state, retry, refreshError, refreshing: state.status === 'success' && attempt !== settledAttempt }
}
export function useBundles(page = 1, search = '', limit = 20) {
  const key = JSON.stringify([page, search, limit])
  const load = useCallback((signal: AbortSignal) => getCatalogBundles({ page, search, limit }, signal).then(data => { if (!signal.aborted && !search) recordBundleExistence(data.pagination.totalRecords); return data }), [page, search, limit])
  return useBundleResource(key, load)
}
export function useBundle(slug: string) {
  const load = useCallback((signal: AbortSignal) => getCatalogBundle(slug, signal), [slug])
  return useBundleResource(slug, load)
}
