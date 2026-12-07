import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { addCartItemInputSchema } from '../schemas/cart.schemas'
import type { AddCartItemInput, CartItem, ProductCartSnapshot } from '../types/cart.types'
import type { WholesalePolicy } from '@/shared/types/pricing'
import { copyCommercialReceipt } from '@/shared/commercial/commercial-clock'
import { cartStorage } from './cart.storage'
import { canIncrementCartItem, isCartItemInStock } from '../domain/cart'
import { cartLineKey, cartSourceFingerprint } from '../domain/cart-identity'

export type CartVerification = { status: 'idle' | 'loading' | 'success' | 'error'; failedKeys: string[]; changes: string[]; reviewRequired: boolean }
export type VerifiedCartSources = { snapshots: AddCartItemInput[]; products: Record<number, ProductCartSnapshot>; policy: WholesalePolicy | null; failedKeys: string[] }
const pending: CartVerification = { status: 'loading', failedKeys: [], changes: [], reviewRequired: false }
function parseInput(input: AddCartItemInput) {
  const parsed = addCartItemInputSchema.safeParse(input)
  if (parsed.success && parsed.data.commercial) copyCommercialReceipt(input.commercial, parsed.data.commercial)
  return parsed
}
const selectorKey = (selector: string | number) => typeof selector === 'number' ? `PRODUCT:${selector}` : selector
export type CartStore = {
  items: CartItem[]; physicalProducts: Record<number, ProductCartSnapshot>; verifiedPolicy: WholesalePolicy | null
  verifiedAt: number; verifiedSelectionRevision: number
  verification: CartVerification; commerceRevision: number; selectionRevision: number; attempt: number
  addItem: (input: AddCartItemInput) => void; reconcileItem: (input: AddCartItemInput) => void
  incrementItem: (key: string | number) => void; decrementItem: (key: string | number) => void; removeItem: (key: string | number) => void
  clearCart: () => void; invalidate: () => void; retry: () => void; acknowledgeChanges: () => void
  applyVerification: (revision: number, sources: VerifiedCartSources) => void
}
export const useCartStore = create<CartStore>()(persist((set, get) => ({
  items: [], physicalProducts: {}, verifiedPolicy: null, verifiedAt: -Infinity, verifiedSelectionRevision: -1, verification: { ...pending, status: 'idle' }, commerceRevision: 0, selectionRevision: 0, attempt: 0,
  addItem(input) {
    const parsed = parseInput(input)
    if (!parsed.success || !isCartItemInStock(parsed.data)) return
    const snapshot = parsed.data, key = cartLineKey(snapshot)
    if (snapshot.kind === 'PRODUCT' && snapshot.priceSale === null) return
    if (snapshot.kind === 'BUNDLE' && (!snapshot.mode || !snapshot.components.length || !Object.values(snapshot.prices).some(tier => tier.eligible && tier.effectivePrice !== null))) return
    const existing = get().items.find(item => cartLineKey(item) === key)
    if (get().items.some(item => item.kind === snapshot.kind && cartLineKey(item) !== key && item.slug === snapshot.slug)) return
    if (!existing && get().items.length >= 100) return
    const nextQuantity = existing ? existing.quantity < snapshot.stockAvailable ? existing.quantity + 1 : existing.quantity : 1
    if (existing && nextQuantity === existing.quantity && cartSourceFingerprint([existing]) === cartSourceFingerprint([{ ...snapshot, quantity: existing.quantity }])) return
    set(state => ({ items: existing ? state.items.map(item => cartLineKey(item) === key ? { ...snapshot, quantity: nextQuantity } : item) : [...state.items, { ...snapshot, quantity: 1 }],
      selectionRevision: state.selectionRevision + 1,
      // Adding another identical verified line changes quantity, not its source.
      ...(existing && cartSourceFingerprint([existing]) === cartSourceFingerprint([{ ...snapshot, quantity: existing.quantity }]) ? {} : { commerceRevision: state.commerceRevision + 1, verification: pending }),
    }))
  },
  reconcileItem(input) {
    const parsed = parseInput(input); if (!parsed.success) return
    const snapshot = parsed.data, existing = get().items.find(item => cartLineKey(item) === cartLineKey(snapshot))
    if (get().items.some(item => item.kind === snapshot.kind && cartLineKey(item) !== cartLineKey(snapshot) && item.slug === snapshot.slug)) return
    if (!existing || cartSourceFingerprint([existing]) === cartSourceFingerprint([{ ...snapshot, quantity: existing.quantity }])) return
    set(state => ({ items: state.items.map(item => cartLineKey(item) === cartLineKey(snapshot) ? { ...snapshot, quantity: item.quantity } : item), commerceRevision: state.commerceRevision + 1, selectionRevision: state.selectionRevision + 1, verification: pending }))
  },
  incrementItem(selector) {
    const key = selectorKey(selector), existing = get().items.find(item => cartLineKey(item) === key)
    if (!existing || !canIncrementCartItem(existing)) return
    set(state => ({ items: state.items.map(item => cartLineKey(item) === key ? { ...item, quantity: item.quantity + 1 } : item), selectionRevision: state.selectionRevision + 1 }))
  },
  decrementItem(selector) {
    const key = selectorKey(selector), existing = get().items.find(item => cartLineKey(item) === key)
    if (!existing || existing.quantity <= 1) return
    set(state => ({ items: state.items.map(item => cartLineKey(item) === key ? { ...item, quantity: item.quantity - 1 } : item), selectionRevision: state.selectionRevision + 1 }))
  },
  removeItem(selector) {
    const key = selectorKey(selector)
    set(state => { const items = state.items.filter(item => cartLineKey(item) !== key); return { items, commerceRevision: state.commerceRevision + 1, selectionRevision: state.selectionRevision + 1, verification: items.length ? pending : { ...pending, status: 'idle' as const } } })
  },
  clearCart() { set(state => ({ items: [], physicalProducts: {}, verifiedPolicy: null, commerceRevision: state.commerceRevision + 1, selectionRevision: state.selectionRevision + 1, verification: { ...pending, status: 'idle' } })) },
  invalidate() { set(state => ({ commerceRevision: state.commerceRevision + 1, selectionRevision: state.selectionRevision + 1, physicalProducts: {}, verifiedPolicy: null, verification: state.items.length ? pending : { ...pending, status: 'idle' } })) },
  retry() { if (!get().items.length) return; set(state => ({ attempt: state.attempt + 1, verification: { ...state.verification, status: 'loading', failedKeys: [] } })) },
  acknowledgeChanges() { set(state => ({ verification: { ...state.verification, reviewRequired: false } })) },
  applyVerification(revision, sources) {
    if (get().commerceRevision !== revision) return
    const changes: string[] = get().verification.reviewRequired ? [...get().verification.changes] : []
    const snapshots = new Map(sources.snapshots.map(input => [cartLineKey(input), input]))
    const items = get().items.map(item => {
      const snapshot = snapshots.get(cartLineKey(item)); if (!snapshot) return item
      const parsed = parseInput(snapshot); if (!parsed.success) return item
      const updated = { ...parsed.data, quantity: item.quantity }
      const previous = item.kind === 'PRODUCT' && item.unitType === null && updated.kind === 'PRODUCT' ? { ...item, unitType: updated.unitType } : item
      // Hydration intentionally discarded offers and bundle prices; unknown references are not evidence of a change.
      let comparable: CartItem = updated
      if (!item.commercial) {
        comparable = updated.kind === 'BUNDLE' && item.kind === 'BUNDLE'
          ? { ...updated, commercial: undefined, prices: item.prices, startsAt: item.startsAt, endsAt: item.endsAt, showCountdown: item.showCountdown, mode: item.mode ?? updated.mode }
          : { ...updated, commercial: undefined }
      }
      if (cartSourceFingerprint([previous]) !== cartSourceFingerprint([comparable])) changes.push(`${item.name}: cambió el precio, la composición o la disponibilidad.`)
      return updated
    })
    for (const [id, product] of Object.entries(sources.products)) {
      const previous = get().physicalProducts[Number(id)]
      if (previous && cartSourceFingerprint([{ ...previous, quantity: 1 }]) !== cartSourceFingerprint([{ ...product, quantity: 1 }])) changes.push(`${product.name}: cambió el precio, la unidad o el stock de un producto físico.`)
    }
    if (get().verifiedPolicy && JSON.stringify(get().verifiedPolicy) !== JSON.stringify(sources.policy)) changes.push('Cambió la condición mayorista vigente.')
    set({ items, physicalProducts: sources.products, verifiedPolicy: sources.policy, verifiedAt: performance.now(), verifiedSelectionRevision: get().selectionRevision,
      verification: { status: sources.failedKeys.length ? 'error' : 'success', failedKeys: sources.failedKeys, changes: [...new Set(changes)], reviewRequired: changes.length > 0 },
    })
  },
}), { name: 'catalogo-web-cart', version: 6, storage: cartStorage, partialize: state => ({ items: state.items }),
  onRehydrateStorage: () => state => { state?.invalidate() },
}))
