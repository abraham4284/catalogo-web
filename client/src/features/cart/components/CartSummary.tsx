import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ProductImage } from '@/shared/components/media/ProductImage'
import { formatCurrency } from '@/shared/utils/format-currency'
import type { CheckoutPreferences } from '@/features/whatsapp/types/whatsapp.types'
import { calculateCartItemCount } from '../domain/cart'
import type { CartPricing } from '../domain/pricing'
import { CartPricingLabel, CartPricingStatus } from './CartPricingStatus'

function OrderLine({ line }: { line: CartPricing['lines'][number] }) {
  const { item, lineTotal } = line
  return <li className="flex min-w-0 items-start gap-3 py-3">
    <Link to={`${item.kind === 'BUNDLE' ? '/combos' : '/productos'}/${item.slug}`} className="flex min-w-0 flex-1 items-start gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-ring" aria-label={`Ver ${item.name}`}>
      <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted [&_span]:px-1 [&_span]:text-[10px]"><ProductImage src={item.imageUrl} alt="" loading="lazy" fallbackLabel="Sin foto" /></span>
      <span className="min-w-0"><span className="line-clamp-2 text-sm font-medium" title={item.name}>{item.name}</span><span className="mt-1 block text-xs text-muted-foreground">Cantidad: {item.quantity}{item.kind === 'BUNDLE' ? ' · Combo' : ''}</span></span>
    </Link>
    <span className="max-w-[45%] text-right text-sm font-semibold tabular-nums [overflow-wrap:anywhere]">{lineTotal === null ? 'Pendiente' : formatCurrency(lineTotal)}</span>
  </li>
}
export function CartSummary({ pricing, delivery, children }: { pricing: CartPricing; delivery?: CheckoutPreferences['delivery']; children?: ReactNode }) {
  const count = calculateCartItemCount(pricing.lines.map(line => line.item))
  return <section aria-labelledby="cart-summary" className="min-w-0 space-y-5 rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-4"><h2 id="cart-summary" className="text-xl font-semibold">Tu pedido</h2><p className="text-xs text-muted-foreground">{count} {count === 1 ? 'unidad comercial' : 'unidades comerciales'}</p></div>
    <ul className="divide-y" aria-label="Artículos del pedido">{pricing.lines.slice(0, 3).map(line => <OrderLine key={line.key} line={line} />)}</ul>
    {pricing.lines.length > 3 && <details className="border-t pt-2"><summary className="min-h-11 cursor-pointer py-3 text-sm font-medium text-primary underline underline-offset-4">Ver los demás artículos ({pricing.lines.length - 3})</summary><ul className="max-h-72 divide-y overflow-y-auto overscroll-contain" aria-label="Demás artículos del pedido">{pricing.lines.slice(3).map(line => <OrderLine key={line.key} line={line} />)}</ul></details>}
    <div aria-live="polite" className="space-y-4 border-t pt-5 break-words">
      <CartPricingLabel pricingType={pricing.effectivePricingType} />
      <dl className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm"><dt>Subtotal de mercadería</dt><dd className="font-medium tabular-nums">{pricing.effectiveSubtotal === null ? 'Pendiente de verificación' : formatCurrency(pricing.effectiveSubtotal)}</dd></div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm"><dt>{delivery === 'Retiro en el local' ? 'Retiro' : 'Envío'}</dt><dd className="text-muted-foreground">{delivery === 'Envío a domicilio' ? 'A coordinar' : delivery ? 'Sin costo de envío' : 'Elegí la entrega'}</dd></div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-t pt-4"><dt className="font-semibold">Total estimado</dt><dd className="text-2xl font-bold tracking-tight tabular-nums">{pricing.effectiveSubtotal === null ? 'Pendiente de verificación' : formatCurrency(pricing.effectiveSubtotal)}</dd></div>
      </dl>
      <CartPricingStatus pricing={pricing} variant="compact" />
    </div>
    {pricing.wholesaleEnabled && <p className="text-xs leading-relaxed text-muted-foreground">¿Ya sos cliente mayorista? Escribinos por WhatsApp para confirmar tu condición mayorista.</p>}
    {children}
  </section>
}
