import { commercialLine, commercialSum } from '@/shared/utils/commercial-money'
import type { CartItem, AddCartItemInput, CartAvailabilityStatus } from '../types/cart.types'
export function isCartItemInStock(item: Pick<AddCartItemInput, 'availabilityStatus' | 'stockAvailable'>): boolean { return item.availabilityStatus === 'in_stock' && item.stockAvailable > 0 }
export function isCartItemQuantityValid(item: CartItem): boolean { return Number.isSafeInteger(item.quantity) && item.quantity >= 1 && item.quantity <= item.stockAvailable }
export function canIncrementCartItem(item: Pick<CartItem, 'quantity' | 'availabilityStatus' | 'stockAvailable'>): boolean { return isCartItemInStock(item) && item.quantity < item.stockAvailable }
export function isCartReadyForInquiry(items: readonly CartItem[]): boolean { return items.length > 0 && items.every(item => isCartItemInStock(item) && isCartItemQuantityValid(item)) }
// Reference-only helpers; the commercial engine owns the selected tier and final total.
export function calculateCartLineTotal(item: CartItem): number {
  const price = item.kind === 'BUNDLE' ? item.prices.retail.effectivePrice : item.priceSale
  if (price === null) return NaN
  try { return commercialLine(price, item.quantity) } catch { return NaN }
}
export function calculateCartTotal(items: readonly CartItem[]): number { try { return commercialSum(items.map(calculateCartLineTotal)) } catch { return NaN } }
export function calculateCartItemCount(items: readonly CartItem[]): number { return items.reduce((total, item) => total + item.quantity, 0) }
export function getCartAvailabilityLabel(status: CartAvailabilityStatus): string { return { in_stock: 'Disponible', out_of_stock: 'Agotado', on_order: 'Por encargo' }[status] }
