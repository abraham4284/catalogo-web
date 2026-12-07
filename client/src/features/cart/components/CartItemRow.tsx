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
    <li className="min-w-0 space-y-3 py-5 first:pt-0 last:pb-0">
      <div className="grid min-w-0 grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:gap-4">
        <Link to={`${item.kind === 'BUNDLE' ? '/combos' : '/productos'}/${item.slug}`} onClick={onNavigate} aria-label={`Ver ${item.name}`} className="flex size-14 items-center justify-center overflow-hidden rounded-lg bg-muted [&_span]:px-1 [&_span]:text-[10px] focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4 sm:size-18">
          <ProductImage src={item.imageUrl} alt="" loading="lazy" fallbackLabel="Sin foto" />
        </Link>
        <div className="min-w-0 space-y-2">
          <Link to={`${item.kind === 'BUNDLE' ? '/combos' : '/productos'}/${item.slug}`} onClick={onNavigate} className="block rounded-md focus-visible:outline-2 focus-visible:outline-ring">
            <h3 id={`${idPrefix}-${key}`} title={item.name} className="line-clamp-2 text-sm font-semibold sm:text-base">{item.name}</h3>
          </Link>
          <p className="text-xs text-muted-foreground">{item.kind === 'BUNDLE' ? 'Combo' : 'Producto'}</p>
          {promotionApplied && baseUnitPrice !== null && baseUnitPrice !== undefined && <p className="text-xs text-muted-foreground">Precio original {pricingType === 'WHOLESALE' ? 'mayorista' : 'minorista'}: <s>{formatCurrency(baseUnitPrice)}</s></p>}
          <p className="text-sm text-muted-foreground">{pricingType === 'WHOLESALE' ? 'Precio unitario mayorista' : 'Precio unitario'}: {unitPrice === null ? 'Por verificar' : formatCurrency(unitPrice)}</p>
          <p className="text-xs">{unitPrice === null ? 'Disponibilidad por verificar' : item.kind === 'BUNDLE' && item.stockAvailable > 0 ? 'Disponibilidad estimada' : getCartAvailabilityLabel(item.availabilityStatus)}</p>
          {!!savings && unitPrice !== null && <p className="text-xs text-primary">Ahorro de esta línea: {formatCurrency(savings)}</p>}
        </div>
      </div>
      {item.kind === 'BUNDLE' && <details className="rounded-lg border px-3 text-sm"><summary className="min-h-11 cursor-pointer py-3">Ver composición del combo</summary><ul className="space-y-2 pb-3">{item.components.map(component => <li key={component.idProduct}><Link className="underline" to={`/productos/${component.slug}`} onClick={onNavigate}>{component.quantity} × {component.name}</Link></li>)}</ul><p className="pb-3 text-xs">Composición informativa por combo; no se cobra por separado.</p></details>}
      {verificationFailed && <p role="status" className="text-sm">No pudimos verificar la disponibilidad actual de este producto.</p>}
      {unitPrice !== null && item.availabilityStatus === 'on_order' && <p className="text-sm">Este producto ahora se vende por encargo.</p>}
      {unitPrice !== null && !isCartItemQuantityValid(item) && item.availabilityStatus === 'in_stock' && <p role="status" className="text-sm">La cantidad supera la disponibilidad actual. Reducila para continuar.</p>}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={item.quantity === 1} aria-label={`Disminuir cantidad de ${item.name}`} onClick={() => decrement(key)} className={buttonClass}>−</button>
          <span className="min-w-4 text-center tabular-nums"><span className="sr-only">Cantidad de {item.name}: </span>{item.quantity}</span>
          <button type="button" disabled={!canIncrementCartItem(item)} aria-label={`Aumentar cantidad de ${item.name}`} onClick={() => increment(key)} className={buttonClass}>+</button>
          <button type="button" onClick={() => remove(key)} aria-label={`Eliminar ${item.name} del carrito`} className="min-h-11 px-2 text-xs underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Eliminar</button>
        </div>
        <p className="min-w-0 text-sm font-semibold tabular-nums">Subtotal: {lineTotal === null ? 'Pendiente' : formatCurrency(lineTotal)}</p>
      </div>
    </li>
  )
}
