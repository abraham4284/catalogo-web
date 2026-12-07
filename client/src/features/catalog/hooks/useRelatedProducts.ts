import { useCallback, useEffect, useState } from 'react'
import { useCommercialRefresh } from '@/shared/commercial/useCommercial'
import { getCatalogProducts } from '../api/catalog.api'
import { selectRelatedProducts } from '../utils/merchandising'
import type { CatalogProductListItem } from '../types/catalog.types'

type Current = { idProduct: number; slug: string; category: { slug: string } }
export function useRelatedProducts(current: Current) {
  const { idProduct, slug, category: { slug: categorySlug } } = current
  const key = `${idProduct}:${slug}:${categorySlug}`
  const [result, setResult] = useState<{ key: string; loading: boolean; items: CatalogProductListItem[] }>({ key: '', loading: true, items: [] })
  const [attempt, setAttempt] = useState(0)
  const refresh = useCallback(() => { setResult({ key, loading: true, items: [] }); setAttempt(n => n + 1) }, [key])
  useCommercialRefresh(result.key === key ? result.items : undefined, refresh)
  useEffect(() => {
    const controller = new AbortController()
    const selection = { idProduct, slug, category: { slug: categorySlug } }
    getCatalogProducts({ categorySlug, page: 1, limit: 9 }, controller.signal).then((data) => {
      if (controller.signal.aborted) return
      setResult({ key, loading: false, items: selectRelatedProducts(data.items, selection) })
    }).catch(() => { if (!controller.signal.aborted) setResult({ key, loading: false, items: [] }) })
    return () => controller.abort()
  }, [idProduct, slug, categorySlug, key, attempt])
  return result.key === key ? result : { loading: true, items: [] }
}
