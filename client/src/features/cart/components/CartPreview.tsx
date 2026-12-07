import { CartPricingLabel, CartPricingStatus } from './CartPricingStatus'
import type { CartPricing } from '../domain/pricing'
import { Link } from 'react-router-dom'
import { useCartStore } from '../store/cart.store'
import { calculateCartItemCount } from '../domain/cart'
import { CartItemRow } from './CartItemRow'
import { formatCurrency } from '@/shared/utils/format-currency'

export function CartPreview({ onNavigate, onContinueShopping, pricing }: { onNavigate: () => void; onContinueShopping: () => void; pricing: CartPricing }) {
  const items = useCartStore((state) => state.items)
  if (items.length === 0) {
    return (
      <div className="space-y-5">
        <p>Tu carrito está vacío.</p>
        <Link to="/productos" onClick={onNavigate} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Ver productos</Link>
      </div>
    )
  }
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">Podés ajustar tu selección. En el carrito completo verificamos precio y disponibilidad antes de continuar.</p>
      <ul>{pricing.lines.map(({ item, unitPrice, lineTotal, baseUnitPrice, promotionApplied, savings }) => <CartItemRow baseUnitPrice={baseUnitPrice} promotionApplied={promotionApplied} savings={savings} unitPrice={unitPrice} lineTotal={lineTotal} pricingType={pricing.effectivePricingType} key={item.kind === 'BUNDLE' ? `BUNDLE:${item.idBundle}` : `PRODUCT:${item.idProduct}`} item={item} idPrefix="preview-product" onNavigate={onNavigate} />)}</ul>
      <div aria-live="polite" className="space-y-2 border-t pt-5">
        <p>Unidades comerciales: {calculateCartItemCount(items)}</p>
        <CartPricingLabel pricingType={pricing.effectivePricingType} />
        <p className="text-xl font-semibold">{pricing.effectivePricingType === 'WHOLESALE' ? 'Total mayorista' : 'Total actual'}: {pricing.effectiveSubtotal === null ? 'Pendiente de verificación' : formatCurrency(pricing.effectiveSubtotal)}</p>
        <p className="text-xs text-muted-foreground">{pricing.lines.length} líneas comerciales; los componentes de combos no se cobran aparte.</p>
      <CartPricingStatus pricing={pricing} variant="compact" />
      </div>
      <button type="button" onClick={onContinueShopping} className="min-h-11 w-full rounded-lg border px-4 py-3 text-center font-medium focus-visible:outline-2 focus-visible:outline-ring">Seguir comprando</button>
      <Link to="/carrito" onClick={onNavigate} className="block min-h-11 rounded-md bg-primary px-4 py-3 text-center font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">Continuar compra</Link>
    </div>
  )
}
