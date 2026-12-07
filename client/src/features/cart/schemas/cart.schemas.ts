import { z } from 'zod'
import { productUnitTypeSchema } from '@/shared/schemas/product-unit'
import { publicSlugSchema } from '@/shared/schemas/public-slug'
import { commercialDateSchema, promotionsSchema } from '@/shared/commercial/commercial.schemas'
import { bundleSnapshotSchema } from '@/shared/commercial/bundle.schema'

const positiveSafeInteger = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
export const cartAvailabilityStatusSchema = z.enum(['in_stock', 'out_of_stock', 'on_order'])
export const cartCommercialSchema = z.object({
  asOf: commercialDateSchema.optional(), nextPriceChangeAt: commercialDateSchema.nullable().optional(),
  promotions: promotionsSchema.optional(), endsAt: commercialDateSchema.nullable().optional(),
})
export const productCartInputSchema = z.object({
  kind: z.literal('PRODUCT').default('PRODUCT'), idProduct: positiveSafeInteger,
  slug: publicSlugSchema, name: z.string().trim().min(1),
  unitType: productUnitTypeSchema.nullable().catch(null),
  priceSale: z.number().finite().nonnegative().nullable(),
  priceWholesale: z.number().finite().positive().nullable(), imageUrl: z.string().nullable(),
  availabilityStatus: cartAvailabilityStatusSchema, stockAvailable: z.number().int().nonnegative(),
  commercial: cartCommercialSchema.optional(),
})
export const bundleCartInputSchema = bundleSnapshotSchema.extend({ mode: bundleSnapshotSchema.shape.mode.nullable(), components: z.array(bundleSnapshotSchema.shape.components.element), kind: z.literal('BUNDLE'), commercial: cartCommercialSchema.optional() })
export const addCartItemInputSchema = z.union([productCartInputSchema, bundleCartInputSchema])
export const cartItemSchema = z.union([
  productCartInputSchema.extend({ quantity: positiveSafeInteger, pendingVerification: z.literal(true).optional() }),
  bundleCartInputSchema.extend({ quantity: positiveSafeInteger, pendingVerification: z.literal(true).optional() }),
])
export const cartStateSchema = z.object({ items: z.array(cartItemSchema).refine(items => {
  const keys = items.map(item => item.kind === 'BUNDLE' ? `BUNDLE:${item.idBundle}` : `PRODUCT:${item.idProduct}`)
  return new Set(keys).size === keys.length && new Set(items.map(item => `${item.kind}:${item.slug}`)).size === items.length
}) })
export const cartStorageEnvelopeSchema = z.object({ version: z.literal(6), state: cartStateSchema })
// Retained as parsing contracts for historical snapshots, never as proof of current commerce.
const oldProduct = productCartInputSchema.omit({ kind: true, commercial: true })
export const v5CartStorageSchema = z.object({ version: z.literal(5), state: z.object({ items: z.array(oldProduct.extend({ quantity: positiveSafeInteger })) }) })
export const v4CartStorageSchema = v5CartStorageSchema.extend({ version: z.literal(4), state: z.object({ items: z.array(oldProduct.omit({ unitType: true }).extend({ quantity: positiveSafeInteger })) }) })
export const legacyCartStorageSchema = z.object({ version: z.literal(3), state: z.object({ items: z.array(oldProduct.omit({ unitType: true, priceSale: true, priceWholesale: true }).extend({ price: z.number().finite().nonnegative(), quantity: positiveSafeInteger })) }) })
