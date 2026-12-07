import { z } from 'zod'
import { publicSlugSchema } from '@/shared/schemas/public-slug'
import { commercialDateSchema } from './commercial.schemas'
const bundleSlugSchema = publicSlugSchema.max(160)

export const bundleTierSchema = z.object({
  eligible: z.boolean(), effectivePrice: z.number().finite().positive().nullable(),
  savings: z.number().finite().positive().nullable().catch(null), reason: z.string().nullable(),
  warnings: z.array(z.string()).optional(),
})
export const bundleModeSchema = z.enum(['FIXED_PRICE', 'AUTO_RETAIL', 'AUTO_WHOLESALE', 'CUSTOM_PRICES'])
// Storage only needs references; v2 network metadata must never become a hydration requirement.
export const bundleSnapshotSchema = z.object({
  idBundle: z.number().int().positive(), name: z.string().trim().min(1), slug: bundleSlugSchema,
  description: z.string().nullable(), imageUrl: z.string().nullable(),
  mode: bundleModeSchema,
  components: z.array(z.object({ idProduct: z.number().int().positive(), slug: publicSlugSchema,
    name: z.string(), imageUrl: z.string().nullable(), quantity: z.number().int().positive(),
  })).min(1),
  stockAvailable: z.number().int().nonnegative(), availabilityStatus: z.enum(['in_stock', 'out_of_stock']),
  prices: z.object({ retail: bundleTierSchema, wholesale: bundleTierSchema }),
  startsAt: commercialDateSchema.nullable(), endsAt: commercialDateSchema.nullable(), showCountdown: z.boolean(),
})

export const bundleCommercialSavingsSchema = z.object({
  amount: z.number().finite().positive().max(9_000_000_000_000),
  percentage: z.number().finite().nonnegative().max(100),
})
export const bundleSchema = bundleSnapshotSchema.extend({
  contractVersion: z.literal(2), canonicalMode: bundleModeSchema,
  commercialSavings: bundleCommercialSavingsSchema.nullable(),
}).refine(bundle => bundle.mode === bundle.canonicalMode, { message: 'El modo canónico no coincide con el combo.', path: ['canonicalMode'] })
