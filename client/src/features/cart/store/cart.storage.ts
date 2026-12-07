import { z } from 'zod'
import type { PersistStorage } from 'zustand/middleware'
import { cartItemSchema, cartStateSchema } from '../schemas/cart.schemas'
import type { CartItem, PersistedCartState } from '../types/cart.types'
import { cartLineKey } from '../domain/cart-identity'

export function persistentCartItems(items: readonly CartItem[]) {
  return items.map(source => { const item = { ...source }; delete item.commercial; delete item.pendingVerification; return item.kind === 'BUNDLE' ? {
    ...item, startsAt: null, endsAt: null, showCountdown: false,
    prices: { retail: { eligible: false, effectivePrice: null, savings: null, reason: 'PENDING_VERIFICATION' }, wholesale: { eligible: false, effectivePrice: null, savings: null, reason: 'PENDING_VERIFICATION' } },
  } : item })
}
function recoverReference(row: Record<string, unknown>) {
  const identity = z.object({ slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), quantity: z.number().int().positive().max(Number.MAX_SAFE_INTEGER) }).safeParse(row)
  if (!identity.success) return undefined
  const common = { ...identity.data, name: typeof row.name === 'string' && row.name.trim() ? row.name : identity.data.slug,
    imageUrl: typeof row.imageUrl === 'string' ? row.imageUrl : null, stockAvailable: Number.isSafeInteger(row.stockAvailable) && Number(row.stockAvailable) >= 0 ? row.stockAvailable : 0,
    availabilityStatus: ['in_stock', 'out_of_stock', 'on_order'].includes(String(row.availabilityStatus)) ? row.availabilityStatus : 'out_of_stock' }
  return row.kind === 'BUNDLE' ? { ...common, kind: 'BUNDLE', idBundle: row.idBundle, mode: null, components: [], description: null,
    startsAt: null, endsAt: null, showCountdown: false,
    prices: { retail: { eligible: false, effectivePrice: null, savings: null, reason: 'PENDING_VERIFICATION' }, wholesale: { eligible: false, effectivePrice: null, savings: null, reason: 'PENDING_VERIFICATION' } },
  } : { ...common, kind: 'PRODUCT', idProduct: row.idProduct, unitType: null, priceSale: null, priceWholesale: null }
}
export function parsePersistedCart(raw: string | null): PersistedCartState {
  if (!raw) return { items: [] }
  try {
    const envelope = z.object({ version: z.number(), state: z.object({ items: z.array(z.unknown()) }) }).safeParse(JSON.parse(raw))
    if (!envelope.success || ![3, 4, 5, 6].includes(envelope.data.version)) return { items: [] }
    const items: CartItem[] = [], keys = new Set<string>(), slugs = new Set<string>()
    for (const value of envelope.data.state.items) {
      const row = z.record(z.string(), z.unknown()).safeParse(value)
      if (!row.success || (envelope.data.version === 6 && row.data.kind !== 'PRODUCT' && row.data.kind !== 'BUNDLE')) continue
      const migrated: Record<string, unknown> = { ...row.data }; delete migrated.commercial
      if (envelope.data.version < 6 || row.data.kind !== 'BUNDLE') {
        Object.assign(migrated, { kind: 'PRODUCT', unitType: envelope.data.version < 5 ? null : row.data.unitType ?? null,
          priceSale: envelope.data.version === 3 ? row.data.price : row.data.priceSale,
          priceWholesale: envelope.data.version === 3 ? null : row.data.priceWholesale })
        if (!Number.isFinite(migrated.priceSale)) migrated.priceSale = null
        if (!Number.isFinite(migrated.priceWholesale) || Number(migrated.priceWholesale) <= 0) migrated.priceWholesale = null
      }
      migrated.pendingVerification = true
      const original = cartItemSchema.safeParse(migrated)
      const parsed = original.success ? original : cartItemSchema.safeParse({ ...recoverReference(migrated), pendingVerification: true })
      if (!parsed.success || keys.has(cartLineKey(parsed.data)) || slugs.has(`${parsed.data.kind}:${parsed.data.slug}`)) continue
      keys.add(cartLineKey(parsed.data)); slugs.add(`${parsed.data.kind}:${parsed.data.slug}`); items.push(parsed.data)
    }
    return { items }
  } catch { return { items: [] } }
}
export const cartStorage: PersistStorage<PersistedCartState> = {
  getItem(name) {
    try { return { state: parsePersistedCart(globalThis.localStorage.getItem(name)), version: 6 } }
    catch { return { state: { items: [] }, version: 6 } }
  },
  setItem(name, value) {
    try { globalThis.localStorage.setItem(name, JSON.stringify({ version: 6, state: { items: persistentCartItems(value.state.items) } })) } catch { /* Keep memory usable. */ }
  },
  removeItem(name) { try { globalThis.localStorage.removeItem(name) } catch { /* Keep memory usable. */ } },
}
export function hasSamePersistedCart(raw: string | null, items: readonly CartItem[]): boolean {
  try {
    const value: unknown = JSON.parse(raw ?? 'null')
    const envelope = z.object({ version: z.literal(6), state: z.object({ items: z.array(cartItemSchema) }) }).safeParse(value)
    const current = cartStateSchema.safeParse({ items: persistentCartItems(items) })
    return envelope.success && current.success && JSON.stringify(persistentCartItems(envelope.data.state.items)) === JSON.stringify(persistentCartItems(current.data.items))
  } catch { return false }
}
