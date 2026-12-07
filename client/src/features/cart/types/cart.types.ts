import type { z } from 'zod'
import type { addCartItemInputSchema, cartItemSchema, cartAvailabilityStatusSchema, cartStateSchema } from '../schemas/cart.schemas'
export type AddCartItemInput = z.input<typeof addCartItemInputSchema>
export type CartItem = z.infer<typeof cartItemSchema>
export type ProductCartItem = Extract<CartItem, { kind: 'PRODUCT' }>
export type ProductCartSnapshot = Omit<ProductCartItem, 'quantity'>
export type BundleCartItem = Extract<CartItem, { kind: 'BUNDLE' }>
export type CartAvailabilityStatus = z.infer<typeof cartAvailabilityStatusSchema>
export type PersistedCartState = z.infer<typeof cartStateSchema>
