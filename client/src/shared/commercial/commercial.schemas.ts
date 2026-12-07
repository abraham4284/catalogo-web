import { z } from 'zod'

export const commercialDateSchema = z.iso.datetime()
export const promotionSchema = z.object({
  idPromotion: z.number().int().positive(),
  originalPrice: z.number().finite().positive(),
  effectivePrice: z.number().finite().positive(),
  discountPercentage: z.number().finite().positive().max(100),
  startsAt: commercialDateSchema.nullable(),
  endsAt: commercialDateSchema.nullable(),
  showCountdown: z.boolean(),
}).refine(p => p.effectivePrice < p.originalPrice
  && (!p.startsAt || !p.endsAt || Date.parse(p.startsAt) < Date.parse(p.endsAt)))
export const promotionsSchema = z.object({
  retail: promotionSchema.nullable().catch(null),
  wholesale: promotionSchema.nullable().catch(null),
}).nullable().catch(null)
export type Promotion = z.infer<typeof promotionSchema>
export type CommercialSnapshot = { asOf?: string; nextPriceChangeAt?: string | null }
