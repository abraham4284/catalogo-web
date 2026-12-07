import { CommercialDecimal as D } from '@/shared/utils/commercial-money'
import type { CartItem } from '../types/cart.types'
export function physicalDemand(items: readonly CartItem[]) {
  const demand = new Map<number, InstanceType<typeof D>>()
  for (const item of items) {
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) throw new Error('Cantidad inválida.')
    const components = item.kind === 'BUNDLE' ? item.components : [{ idProduct: item.idProduct, quantity: 1 }]
    for (const component of components) {
      if (!Number.isSafeInteger(component.idProduct) || component.idProduct <= 0 || !Number.isSafeInteger(component.quantity) || component.quantity <= 0) throw new Error('Composición inválida.')
      const count = new D(component.quantity).mul(item.quantity)
      demand.set(component.idProduct, (demand.get(component.idProduct) ?? new D(0)).plus(count))
    }
  }
  return [...demand].sort(([a], [b]) => a - b).map(([idProduct, quantity]) => {
    if (!quantity.isInteger() || quantity.gt(Number.MAX_SAFE_INTEGER)) throw new Error('Cantidad fuera de rango.')
    return { idProduct, quantity: quantity.toNumber() }
  })
}
