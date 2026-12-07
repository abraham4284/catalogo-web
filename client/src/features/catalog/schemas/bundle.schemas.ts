import { z } from 'zod'
import { publicSlugSchema } from '@/shared/schemas/public-slug'
import { commercialDateSchema } from '@/shared/commercial/commercial.schemas'

export const bundleSlugSchema = publicSlugSchema.max(160)
export { bundleSchema, bundleTierSchema } from '@/shared/commercial/bundle.schema'
import { bundleSchema } from '@/shared/commercial/bundle.schema'
const metadata = { asOf: commercialDateSchema, nextPriceChangeAt: commercialDateSchema.nullable(), wholesaleIsEstimate: z.boolean() }
export const bundleDetailSchema = bundleSchema.safeExtend(metadata)
export const bundlesResponseSchema = z.object({
  ...metadata, items: z.array(bundleSchema),
  pagination: z.object({ page: z.number().int().positive(), limit: z.number().int().min(1).max(100), totalRecords: z.number().int().nonnegative(), totalPages: z.number().int().positive() }),
}).transform(page => ({ ...page, items: page.items.map(item => ({ ...item, asOf: page.asOf, nextPriceChangeAt: page.nextPriceChangeAt, wholesaleIsEstimate: page.wholesaleIsEstimate })) }))
export const bundlesQuerySchema = z.object({ page: z.number().int().positive().default(1), limit: z.number().int().min(1).max(100).default(20), search: z.string().trim().max(150).optional() }).strict()
export type Bundle = z.infer<typeof bundleDetailSchema>
export type BundlesResponse = z.infer<typeof bundlesResponseSchema>

export const BUNDLE_CONTRACT_VERSION = 2 as const
