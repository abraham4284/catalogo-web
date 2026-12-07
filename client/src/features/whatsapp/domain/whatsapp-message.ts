import { normalizeCheckoutNotes } from './checkout-notes'
import { formatCurrency } from '@/shared/utils/format-currency'
import { commercialLine, commercialSum } from '@/shared/utils/commercial-money'
import type { PricingType } from '@/shared/types/pricing'
import type { WhatsAppCheckoutItem, CheckoutPreferences } from '../types/whatsapp.types'
export function buildWhatsAppCheckoutMessage(items: readonly WhatsAppCheckoutItem[], pricingType: PricingType = 'RETAIL', preferences: CheckoutPreferences = {}): string {
  if (!items.length || !['RETAIL', 'WHOLESALE'].includes(pricingType)) throw new Error('La consulta requiere líneas válidas.')
  if (preferences.payment && !['Efectivo', 'Transferencia'].includes(preferences.payment)) throw new Error('Pago inválido.')
  if (preferences.delivery && !['Retiro en el local', 'Envío a domicilio'].includes(preferences.delivery)) throw new Error('Entrega inválida.')
  const lines = items.map(item => {
    const name = item.name.replace(/\s+/g, ' ').trim()
    const total = commercialLine(item.unitPrice, item.quantity)
    if (!name || !Number.isFinite(item.lineTotal) || item.lineTotal !== total) throw new Error('Los datos de la consulta no son válidos.')
    return `- ${item.quantity} × ${name} — ${formatCurrency(item.unitPrice)} c/u — Subtotal: ${formatCurrency(total)}`
  })
  const total = commercialSum(items.map(item => item.lineTotal))
  const notes = normalizeCheckoutNotes(preferences.notes)
  return ['¡Hola! Quiero consultar por estos productos:', '', ...lines, '', `Total: ${formatCurrency(total)}`, '',
    ...(preferences.payment ? [`Pago: ${preferences.payment}`] : []),
    ...(preferences.delivery ? [`Entrega: ${preferences.delivery}`] : []),
    ...(notes ? [`Indicaciones: ${notes}`] : []), '',
    '¿Me confirman la disponibilidad para coordinar mi compra? ¡Gracias!',
  ].join('\n')
}
