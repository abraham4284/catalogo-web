import { useEffect, useRef, useState } from 'react'
import { getCatalogProductBySlug } from '@/features/catalog'
import { useCartStore, type CartItem } from '@/features/cart'
import { getCartVerificationKey, getCartSnapshotKey, revalidateCartProducts, type CartVerificationTarget } from './cart-catalog-revalidation'

type VerificationState =
  | { status: 'idle' | 'loading' | 'success'; failedProductIds: number[] }
  | { status: 'error'; failedProductIds: number[] }

export function useCartCatalogRevalidation(items: readonly CartItem[]) {
  const key = getCartVerificationKey(items)
  const snapshotKey = getCartSnapshotKey(items)
  const completedRef = useRef<{ key: string; snapshotKey: string; attempt: number } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: string; snapshotKey: string; attempt: number; state: VerificationState }>()

  useEffect(() => {
    const completed = completedRef.current
    if (completed?.key === key && completed.snapshotKey === snapshotKey && completed.attempt === attempt) return
    const targets: CartVerificationTarget[] = JSON.parse(key)
    if (targets.length === 0) return
    const controller = new AbortController()
    revalidateCartProducts(targets, getCatalogProductBySlug, controller.signal).then((verification) => {
      if (!verification || controller.signal.aborted
        || getCartVerificationKey(useCartStore.getState().items) !== key
        || getCartSnapshotKey(useCartStore.getState().items) !== snapshotKey) return
      verification.snapshots.forEach((snapshot) => useCartStore.getState().reconcileItem(snapshot))
      const verifiedSnapshotKey = getCartSnapshotKey(useCartStore.getState().items)
      completedRef.current = { key, snapshotKey: verifiedSnapshotKey, attempt }
      setResult({ key, snapshotKey: verifiedSnapshotKey, attempt, state: {
        status: verification.failedProductIds.length > 0 ? 'error' : 'success',
        failedProductIds: verification.failedProductIds,
      } })
    })
    return () => controller.abort()
  }, [key, snapshotKey, attempt])

  const state: VerificationState = items.length === 0
    ? { status: 'idle', failedProductIds: [] }
    : result?.key === key && result.snapshotKey === snapshotKey && result.attempt === attempt
      ? result.state : { status: 'loading', failedProductIds: [] }
  return { ...state, retry: () => setAttempt((value) => value + 1) }
}
