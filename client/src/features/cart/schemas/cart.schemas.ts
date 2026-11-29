import { z } from 'zod'
import { productUnitTypeSchema } from '@/shared/schemas/product-unit'
import { publicSlugSchema } from '@/shared/schemas/public-slug'

const positiveSafeInteger = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
export const cartAvailabilityStatusSchema = z.enum(['in_stock', 'out_of_stock', 'on_order'])

export const addCartItemInputSchema = z.object({
  idProduct: positiveSafeInteger,
  slug: publicSlugSchema,
  name: z.string().trim().min(1),
  unitType: productUnitTypeSchema.nullable().catch(null),
  priceSale: z.number().finite().nonnegative(),
  priceWholesale: z.number().finite().positive().nullable(),
  imageUrl: z.string().nullable(),
  availabilityStatus: cartAvailabilityStatusSchema,
  stockAvailable: z.number().int().nonnegative(),
})

export const cartItemSchema = addCartItemInputSchema.extend({ quantity: positiveSafeInteger })

export const cartStateSchema = z.object({
  items: z.array(cartItemSchema).refine(
    (items) => new Set(items.map((item) => item.idProduct)).size === items.length
      && new Set(items.map((item) => item.slug)).size === items.length,
  ),
})

export const cartStorageEnvelopeSchema = z.object({
  version: z.literal(5),
  state: cartStateSchema,
})

export const legacyCartStorageSchema = z.object({
  version: z.literal(3),
  state: z.object({ items: z.array(addCartItemInputSchema.omit({ priceSale: true, priceWholesale: true, unitType: true }).extend({
    price: z.number().finite().nonnegative(), quantity: positiveSafeInteger,
  })).refine(items => new Set(items.map(item => item.idProduct)).size === items.length
    && new Set(items.map(item => item.slug)).size === items.length) }),
})

export const v4CartStorageSchema = cartStorageEnvelopeSchema.extend({
  version: z.literal(4),
  state: z.object({ items: z.array(cartItemSchema.omit({ unitType: true })).refine(items =>
    new Set(items.map(item => item.idProduct)).size === items.length && new Set(items.map(item => item.slug)).size === items.length) }),
})
