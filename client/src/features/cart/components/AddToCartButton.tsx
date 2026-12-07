import { cartLineKey } from '../domain/cart-identity'
import { isCartSnapshotCurrent } from '../domain/pricing'
import { useCommercialTick } from '@/shared/commercial/useCommercial'
import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { showCartAddedToast } from '../utils/show-cart-added-toast'
import { useCartStore } from '../store/cart.store'
import type { AddCartItemInput } from '../types/cart.types'
import { canIncrementCartItem, isCartItemInStock } from '../domain/cart'

export function AddToCartButton({ product, onAdded, onAddedFeedback }: {
  product: AddCartItemInput; onAdded?: () => void
  onAddedFeedback?: (addition: { wasEmpty: boolean; trigger: HTMLButtonElement }) => boolean
}) {
  useCommercialTick(!!product.commercial?.asOf)
  const key = cartLineKey(product)
  const addItem = useCartStore((state) => state.addItem)
  const [addedProductId, setAddedProductId] = useState<string | null>(null)
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const quantity = useCartStore((state) => state.items.find((item) => cartLineKey(item) === key)?.quantity ?? 0)
  const inStock = isCartItemInStock(product)
  const canAdd = isCartSnapshotCurrent(product) && canIncrementCartItem({ ...product, quantity })
  const added = addedProductId === key

  useEffect(() => () => clearTimeout(resetTimer.current), [])

  function handleAdd(event: MouseEvent<HTMLButtonElement>) {
    if (added || !canAdd) return
    const beforeItems = useCartStore.getState().items
    const before = beforeItems.find((item) => cartLineKey(item) === key)?.quantity ?? 0
    addItem(product)
    const after = useCartStore.getState().items.find((item) => cartLineKey(item) === key)?.quantity ?? 0
    if (after <= before) return

    setAddedProductId(key)
    clearTimeout(resetTimer.current)
    resetTimer.current = setTimeout(() => setAddedProductId(null), 1200)
    const panelOpened = onAddedFeedback?.({ wasEmpty: beforeItems.length === 0, trigger: event.currentTarget }) === true
    if (!panelOpened) showCartAddedToast(product.name)
    onAdded?.()
  }

  return (
    <div className="space-y-2">
      <button type="button" disabled={added || !canAdd} onClick={handleAdd} data-added={added || undefined} className="min-h-11 w-full rounded-lg bg-primary px-4 py-3 text-sm text-primary-foreground transition-colors data-[added]:bg-primary/85 data-[added]:disabled:opacity-100 data-[added]:disabled:cursor-default disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4 motion-reduce:transition-none">
        {added ? <><span aria-hidden="true">✓ </span>Agregado</> : inStock ? 'Comprar' : 'No disponible'}
      </button>
      {inStock && !canAdd && <p className="text-sm text-muted-foreground">No podés agregar más por la disponibilidad actual.</p>}
    </div>
  )
}
