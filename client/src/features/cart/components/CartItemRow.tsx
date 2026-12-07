import { cartLineKey } from '../domain/cart-identity'
import { Link } from 'react-router-dom'
import { formatCurrency } from '@/shared/utils/format-currency'
import type { PricingType } from '@/shared/types/pricing'
import { getCartAvailabilityLabel, canIncrementCartItem, isCartItemQuantityValid } from '../domain/cart'
import { ProductImage } from '@/shared/components/media/ProductImage'
import { useCartStore } from '../store/cart.store'
import type { CartItem } from '../types/cart.types'

export function CartItemRow({ item, unitPrice, lineTotal, pricingType, verificationFailed = false, baseUnitPrice, promotionApplied, savings, idPrefix = 'cart-product', onNavigate }: {
  item: CartItem; unitPrice: number | null; lineTotal: number | null; pricingType: PricingType; baseUnitPrice?: number | null; promotionApplied?: boolean; savings?: number; verificationFailed?: boolean; idPrefix?: string; onNavigate?: () => void
}) {
  const key = cartLineKey(item)
  const increment = useCartStore((state) => state.incrementItem)
  const decrement = useCartStore((state) => state.decrementItem)
  const remove = useCartStore((state) => state.removeItem)
  const buttonClass = 'min-h-11 min-w-11 rounded-lg border bg-background px-3 py-2 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2'
  return (
    <li className="min-w-0 space-y-4 border-b py-6 first:pt-0">
      <Link to={`${item.kind === 'BUNDLE' ? '/combos' : '/productos'}/${item.slug}`} onClick={onNavigate} aria-labelledby={`${idPrefix}-${key}`} className="flex min-w-0 items-start gap-4 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted sm:size-24">
          <ProductImage src={item.imageUrl} alt={item.name} loading="lazy" />
        </div>
        <h2 id={`${idPrefix}-${key}`} className="min-w-0 break-words text-lg font-medium">{item.name}</h2>
      </Link>
      <p className="text-xs font-medium text-muted-foreground">{item.kind === 'BUNDLE' ? 'Combo' : 'Producto'}</p>
      {item.kind === 'BUNDLE' && <details className="rounded-lg border p-3 text-sm"><summary className="min-h-11 cursor-pointer py-2">Ver composición del combo</summary><ul className="space-y-2">{item.components.map(component => <li key={component.idProduct}><Link className="underline" to={`/productos/${component.slug}`} onClick={onNavigate}>{component.quantity} × {component.name}</Link></li>)}</ul><p className="mt-3 text-xs">Composición informativa por combo; no se cobra por separado.</p></details>}
      <div className="space-y-2">
        {promotionApplied && baseUnitPrice !== null && baseUnitPrice !== undefined && <p className="text-xs text-muted-foreground">Precio original {pricingType === 'WHOLESALE' ? 'mayorista' : 'minorista'}: <s>{formatCurrency(baseUnitPrice)}</s></p>}
        <p className="text-sm text-muted-foreground">{pricingType === 'WHOLESALE' ? 'Precio unitario mayorista' : 'Precio unitario'}: {unitPrice === null ? 'Por verificar' : formatCurrency(unitPrice)}</p>
        <p className="text-sm">{unitPrice === null ? 'Disponibilidad por verificar' : item.kind === 'BUNDLE' && item.stockAvailable > 0 ? 'Disponibilidad estimada' : getCartAvailabilityLabel(item.availabilityStatus)}</p>
        {!!savings && unitPrice !== null && <p className="text-xs text-primary">Ahorro de esta línea: {formatCurrency(savings)}</p>}
        {verificationFailed && <p role="status" className="text-sm">No pudimos verificar la disponibilidad actual de este producto.</p>}
        {unitPrice !== null && item.availabilityStatus === 'on_order' && <p className="text-sm">Este producto ahora se vende por encargo.</p>}
        {unitPrice !== null && !isCartItemQuantityValid(item) && item.availabilityStatus === 'in_stock' && <p role="status" className="text-sm">La cantidad supera la disponibilidad actual. Reducila para continuar.</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={item.quantity === 1} aria-label={`Disminuir cantidad de ${item.name}`} onClick={() => decrement(key)} className={buttonClass}>−</button>
        <span className="break-all"><span className="sr-only">Cantidad de {item.name}: </span>{item.quantity}</span>
        <button type="button" disabled={!canIncrementCartItem(item)} aria-label={`Aumentar cantidad de ${item.name}`} onClick={() => increment(key)} className={buttonClass}>+</button>
        <button type="button" onClick={() => remove(key)} aria-label={`Eliminar ${item.name} del carrito`} className="px-3 py-2 text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Eliminar</button>
      </div>
      <p className="min-w-0 font-semibold">Subtotal: {lineTotal === null ? 'Pendiente' : formatCurrency(lineTotal)}</p>
    </li>
  )
}
