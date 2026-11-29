import { z } from 'zod'

export const productUnitTypeSchema = z.enum(['UNIT', 'KG', 'GRAM', 'LITER', 'METER'])
export type ProductUnitType = z.infer<typeof productUnitTypeSchema>
