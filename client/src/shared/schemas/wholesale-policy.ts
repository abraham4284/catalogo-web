import { z } from 'zod'
import { isWholesalePolicyValid } from '../utils/wholesale-policy'

export const wholesalePolicySchema = z.object({
  wholesaleEnabled: z.boolean(),
  wholesaleQualificationType: z.enum(['AMOUNT', 'QUANTITY']),
  wholesaleMinimumAmount: z.number().finite().nullable().catch(null),
  wholesaleMinimumQuantity: z.number().finite().nullable().catch(null),
}).refine(isWholesalePolicyValid, 'La condición mayorista activa no es válida.')
