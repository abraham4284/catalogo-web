import { formatCurrency } from '@/shared/utils/format-currency'
import { commercialLine, commercialSum } from '@/shared/utils/commercial-money'
import type { PricingType } from '@/shared/types/pricing'
import type { WhatsAppCheckoutItem } from '../types/whatsapp.types'
export function buildWhatsAppCheckoutMessage(items: readonly WhatsAppCheckoutItem[], pricingType: PricingType = 'RETAIL'): string {
  if (!items.length || !['RETAIL', 'WHOLESALE'].includes(pricingType)) throw new Error('La consulta requiere líneas válidas.')
  const lines = items.flatMap(item => {
    const name = item.name.replace(/\s+/g, ' ').trim()
    const total = commercialLine(item.unitPrice, item.quantity)
    if (!name || !Number.isFinite(item.lineTotal) || item.lineTotal !== total) throw new Error('Los datos de la consulta no son válidos.')
    const bundle = item.kind === 'BUNDLE'
    if (bundle && (!item.components?.length || item.components.some(c => !c.name.trim() || !Number.isSafeInteger(c.quantity) || c.quantity <= 0))) throw new Error('Composición inválida.')
    return [`- ${item.quantity} x ${bundle ? 'Combo' : 'Producto'}: ${name} — ${formatCurrency(item.unitPrice)} c/u — subtotal ${formatCurrency(total)}`,
      ...(bundle ? [`  Incluye por combo (informativo, sin cargo adicional): ${item.components!.map(c => `${c.quantity} x ${c.name.replace(/\s+/g, ' ').trim()}`).join('; ')}.`] : [])]
  })
  const total = commercialSum(items.map(item => item.lineTotal))
  return ['Hola, quiero consultar por esta propuesta de productos y combos:', '',
    `Tipo: propuesta ${pricingType === 'WHOLESALE' ? 'mayorista' : 'minorista'} estimada`, '', ...lines, '',
    `Total estimado de mercadería: ${formatCurrency(total)}`, '',
    'La condición comercial es estimada; no acredita mi condición de cliente mayorista.',
    'Quisiera confirmar en Cajora cliente, precio final, stock conjunto y entrega. La web no reserva productos. Gracias.',
  ].join('\n')
}
