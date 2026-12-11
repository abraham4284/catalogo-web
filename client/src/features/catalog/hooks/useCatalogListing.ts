import { useCommercialRefresh } from '@/shared/commercial/useCommercial'
import { useCallback, useEffect, useState } from 'react'
import { getCatalogCategories, getCatalogProducts } from '../api/catalog.api'
import type { CatalogCategory, CatalogProductsResponse } from '../types/catalog.types'
import type { CatalogRequestState } from '../types/catalog-request.types'
import { getCatalogPresentationError } from '../utils/catalog-presentation-error'
import type { CatalogFilters } from '../utils/catalog-url'
import { validateCatalogSearch } from '../utils/catalog-search'

type CatalogListingState = {
  categories: CatalogRequestState<CatalogCategory[]>
  products: CatalogRequestState<CatalogProductsResponse>
  retry: () => void
  searchError?: string
}

export function useCatalogListing({ page, search, categorySlug }: CatalogFilters): CatalogListingState {
  const validation = validateCatalogSearch(search)
  const searchError = validation.valid ? undefined : validation.message
  const [categories, setCategories] = useState<CatalogRequestState<CatalogCategory[]>>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const key = JSON.stringify([page, search, categorySlug])
  const [result, setResult] = useState<{ key: string; state: CatalogRequestState<CatalogProductsResponse> }>({
    key: '', state: { status: 'loading' },
  })

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    getCatalogCategories(signal).then((data) => {
      if (!signal.aborted) setCategories({ status: 'success', data })
    }).catch((error: unknown) => {
      const message = getCatalogPresentationError(error)
      if (!signal.aborted && message) setCategories({ status: 'error', message })
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (searchError) return
    const controller = new AbortController()
    const { signal } = controller
    getCatalogProducts({ page, limit: 24, search, categorySlug }, signal).then((data) => {
      if (!signal.aborted) { setResult({ key, state: { status: 'success', data } }) }
    }).catch((error: unknown) => {
      const message = getCatalogPresentationError(error)
      if (!signal.aborted && message) setResult({ key, state: { status: 'error', message } })
    })
    return () => controller.abort()
  }, [page, search, categorySlug, key, attempt, searchError])

  // Changed URL parameters immediately hide data belonging to an older request.
  const retry = useCallback(() => { setResult({ key, state: { status: 'loading' } }); setAttempt(n => n + 1) }, [key])
  useCommercialRefresh(!searchError && result.key === key && result.state.status === 'success' ? result.state.data : undefined, retry)
  return { retry, categories, searchError, products: !searchError && result.key === key ? result.state : { status: 'loading' } }
}
