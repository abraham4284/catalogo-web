export { useCartStore } from './store/cart.store'
export { AddToCartButton } from './components/AddToCartButton'
export { CartItemRow } from './components/CartItemRow'
export { CartSummary } from './components/CartSummary'
export { CartPreview } from './components/CartPreview'
export { calculateCartLineTotal, calculateCartTotal, calculateCartItemCount } from './domain/cart'
export { getCartAvailabilityLabel, isCartItemInStock, isCartItemQuantityValid, isCartReadyForInquiry, canIncrementCartItem } from './domain/cart'
export type { CartItem, AddCartItemInput, CartAvailabilityStatus } from './types/cart.types'

export { calculateCartPricing } from './domain/pricing'
export type { CartPricing } from './domain/pricing'

export { hasSamePersistedCart } from './store/cart.storage'

export { cartLineKey } from './domain/cart-identity'
export type { ProductCartSnapshot } from './types/cart.types'
