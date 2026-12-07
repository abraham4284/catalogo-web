import { z } from 'zod'
import { publicSlugSchema } from '@/shared/schemas/public-slug'
import { commercialDateSchema } from '@/shared/commercial/commercial.schemas'

export const bundleSlugSchema = publicSlugSchema.max(160)
export const bundleTierSchema = z.object({
  eligible: z.boolean(), effectivePrice: z.number().finite().positive().nullable(),
  savings: z.number().finite().positive().nullable().catch(null), reason: z.string().nullable(),
  warnings: z.array(z.string()).optional(),
})
export const bundleSchema = z.object({
  idBundle: z.number().int().positive(), name: z.string().trim().min(1), slug: bundleSlugSchema,
  description: z.string().nullable(), imageUrl: z.string().nullable(),
  mode: z.enum(['FIXED_PRICE', 'AUTO_RETAIL', 'AUTO_WHOLESALE']),
  components: z.array(z.object({ idProduct: z.number().int().positive(), slug: publicSlugSchema,
    name: z.string(), imageUrl: z.string().nullable(), quantity: z.number().int().positive(),
  })).min(1),
  stockAvailable: z.number().int().nonnegative(), availabilityStatus: z.enum(['in_stock', 'out_of_stock']),
  prices: z.object({ retail: bundleTierSchema, wholesale: bundleTierSchema }),
  startsAt: commercialDateSchema.nullable(), endsAt: commercialDateSchema.nullable(), showCountdown: z.boolean(),
})
const metadata = { asOf: commercialDateSchema, nextPriceChangeAt: commercialDateSchema.nullable(), wholesaleIsEstimate: z.boolean() }
export const bundleDetailSchema = bundleSchema.extend(metadata)
export const bundlesResponseSchema = z.object({
  ...metadata, items: z.array(bundleSchema),
  pagination: z.object({ page: z.number().int().positive(), limit: z.number().int().min(1).max(100), totalRecords: z.number().int().nonnegative(), totalPages: z.number().int().positive() }),
}).transform(page => ({ ...page, items: page.items.map(item => ({ ...item, asOf: page.asOf, nextPriceChangeAt: page.nextPriceChangeAt, wholesaleIsEstimate: page.wholesaleIsEstimate })) }))
export const bundlesQuerySchema = z.object({ page: z.number().int().positive().default(1), limit: z.number().int().min(1).max(100).default(20), search: z.string().trim().max(150).optional() }).strict()
export type Bundle = z.infer<typeof bundleDetailSchema>
export type BundlesResponse = z.infer<typeof bundlesResponseSchema>
