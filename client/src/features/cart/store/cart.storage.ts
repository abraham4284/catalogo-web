import type { PersistStorage } from 'zustand/middleware'
import { cartStorageEnvelopeSchema, legacyCartStorageSchema, v4CartStorageSchema, cartStateSchema } from '../schemas/cart.schemas'
import type { CartItem, PersistedCartState } from '../types/cart.types'

export function parsePersistedCart(raw: string | null): PersistedCartState {
  if (!raw) return { items: [] }
  try {
    const value: unknown = JSON.parse(raw)
    const parsed = cartStorageEnvelopeSchema.safeParse(value)
    // A persisted unit is historical, not a fresh public API verification.
    if (parsed.success) return { items: parsed.data.state.items.map(item => ({ ...item, unitType: null })) }
    const v4 = v4CartStorageSchema.safeParse(value)
    if (v4.success) return { items: v4.data.state.items.map(item => ({ ...item, unitType: null })) }
    const legacy = legacyCartStorageSchema.safeParse(value)
    return legacy.success ? { items: legacy.data.state.items.map(({ price, ...item }) => ({ ...item, priceSale: price, priceWholesale: null, unitType: null })) } : { items: [] }
  } catch {
    return { items: [] }
  }
}

export const cartStorage: PersistStorage<PersistedCartState> = {
  getItem(name) {
    try {
      return { state: parsePersistedCart(globalThis.localStorage.getItem(name)), version: 5 }
    } catch {
      return { state: { items: [] }, version: 5 }
    }
  },
  setItem(name, value) {
    try {
      globalThis.localStorage.setItem(name, JSON.stringify(value))
    } catch {
      // Storage can be unavailable or full; keep the in-memory cart usable.
    }
  },
  removeItem(name) {
    try {
      globalThis.localStorage.removeItem(name)
    } catch {
      // Storage access must not prevent cart interactions.
    }
  },
}

// Ignore another tab echoing the exact snapshot already held locally.
export function hasSamePersistedCart(raw: string | null, items: readonly CartItem[]): boolean {
  try {
    const incoming = cartStorageEnvelopeSchema.safeParse(JSON.parse(raw ?? 'null'))
    const current = cartStateSchema.safeParse({ items })
    return incoming.success && current.success && JSON.stringify(incoming.data.state) === JSON.stringify(current.data)
  } catch { return false }
}
