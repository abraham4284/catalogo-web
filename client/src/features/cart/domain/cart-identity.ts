import type { AddCartItemInput, CartItem } from '../types/cart.types'
export function cartLineKey(item: AddCartItemInput | CartItem): string {
  return item.kind === 'BUNDLE' ? `BUNDLE:${item.idBundle}` : `PRODUCT:${item.idProduct}`
}
export function cartSourceFingerprint(items: readonly CartItem[]): string {
  return JSON.stringify(items.map((line) => { const item = { ...line }; delete (item as Partial<CartItem>).quantity; const commercial = item.commercial; delete item.commercial; delete item.pendingVerification; return { ...item, commercial: commercial?.promotions?.retail || commercial?.promotions?.wholesale ? { promotions: commercial.promotions } : undefined } }).sort((a, b) => cartLineKey(a).localeCompare(cartLineKey(b))))
}
export function cartSelectionKey(items: readonly CartItem[]): string {
  return JSON.stringify(items.map(item => [cartLineKey(item), item.slug, item.quantity]))
}
