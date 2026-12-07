import type { PricingType } from '@/shared/types/pricing'
import { getWhatsAppNumber } from '@/config/env'
import { buildWhatsAppCheckoutMessage } from '../domain/whatsapp-message'
import type { WhatsAppCheckoutItem, CheckoutPreferences } from '../types/whatsapp.types'
import { buildWhatsAppUrl } from './whatsapp-url'

export function getWhatsAppCheckoutHref(items: readonly WhatsAppCheckoutItem[], pricingType: PricingType = 'RETAIL', preferences: CheckoutPreferences = {}): string | undefined {
  if (items.length === 0) return undefined
  try {
    const number = getWhatsAppNumber()
    return buildWhatsAppUrl(number, buildWhatsAppCheckoutMessage(items, pricingType, preferences))
  } catch {
    return undefined
  }
}
