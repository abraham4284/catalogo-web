import { getWhatsAppNumber } from '@/config/env'
import { formatCurrency } from '@/shared/utils/format-currency'
import { buildWhatsAppUrl } from './whatsapp-url'

export type InquiryPrice = { label: 'Minorista' | 'Mayorista'; amount: number }
export function commercialInquiryMessage(name: string, prices: readonly InquiryPrice[], components?: readonly { name: string; quantity: number }[]) {
  if (!name.trim() || !prices.length || prices.some(p => !Number.isFinite(p.amount) || p.amount <= 0)) return undefined
  const composition = components?.map(c => `${c.quantity} × ${c.name}`).join('; ')
  return [
    `¡Hola! Quisiera consultar ${components ? 'este combo' : 'esta oferta'} de VITRUNO: ${name}.`,
    ...(composition ? [`Composición: ${composition}.`] : []),
    ...prices.map(p => `${p.label}${components ? ' estimado' : ' en oferta'}: ${formatCurrency(p.amount)}.`),
    ...(prices.some(p => p.label === 'Mayorista') ? ['Quisiera confirmar si mi compra cumple la condición mayorista vigente.'] : []),
    'Precio y disponibilidad sujetos a confirmación. ¿Me confirman el precio, stock y condiciones de entrega?',
  ].join('\n')
}
export function getCommercialInquiryHref(message: string | undefined) {
  if (!message) return undefined
  try { return buildWhatsAppUrl(getWhatsAppNumber(), message) } catch { return undefined }
}
