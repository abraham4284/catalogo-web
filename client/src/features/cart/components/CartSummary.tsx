import { useEffect, useRef, useState } from 'react'
import { ProductImage } from '@/shared/components/media/ProductImage'
import { formatCurrency } from '@/shared/utils/format-currency'
import type { CheckoutPreferences } from '@/features/whatsapp/types/whatsapp.types'
import { calculateCartItemCount } from '../domain/cart'
import type { CartPricing } from '../domain/pricing'
import { CartPricingLabel, CartPricingStatus } from './CartPricingStatus'

function OrderLine({ line }: { line: CartPricing['lines'][number] }) {
  const { item, lineTotal } = line
  return <li className="flex min-w-0 items-start gap-3 py-3">
    <div className="flex min-w-0 flex-1 items-start gap-3">
      <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted [&_span]:px-1 [&_span]:text-[10px]"><ProductImage src={item.imageUrl} alt="" loading="lazy" fallbackLabel="Sin foto" /></span>
      <span className="min-w-0"><span className="line-clamp-2 text-sm font-medium" title={item.name}>{item.name}</span><span className="mt-1 block text-xs text-muted-foreground">Cantidad: {item.quantity}{item.kind === 'BUNDLE' ? ' · Combo' : ''}</span></span>
    </div>
    <span className="max-w-[45%] text-right text-sm font-semibold tabular-nums [overflow-wrap:anywhere]">{lineTotal === null ? 'Pendiente' : formatCurrency(lineTotal)}</span>
  </li>
}
export function CartSummary({ pricing, delivery, onEditCart, className = '' }: {
  pricing: CartPricing; delivery?: CheckoutPreferences['delivery']; onEditCart: (trigger: HTMLButtonElement) => void; className?: string
}) {
  const panel = useRef<HTMLElement>(null), list = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState({ scrollable: false, sticky: false })
  useEffect(() => {
    const panelNode = panel.current, listNode = list.current
    if (!panelNode || !listNode) return
    const measure = () => {
      const scrollable = listNode.scrollHeight > listNode.clientHeight + 1
      const sticky = panelNode.getBoundingClientRect().height <= window.innerHeight - 48
      setLayout(current => current.scrollable === scrollable && current.sticky === sticky ? current : { scrollable, sticky })
    }
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    observer?.observe(panelNode)
    observer?.observe(listNode)
    if (listNode.firstElementChild) observer?.observe(listNode.firstElementChild)
    const frame = requestAnimationFrame(measure)
    window.addEventListener('resize', measure)
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener('resize', measure) }
  }, [])
  const count = calculateCartItemCount(pricing.lines.map(line => line.item))
  return <section ref={panel} aria-labelledby="cart-summary" className={`min-w-0 space-y-5 rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:p-6 ${className} ${layout.sticky ? 'lg:sticky lg:top-6' : ''}`}>
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-4"><h2 id="cart-summary" className="text-xl font-semibold">Tu pedido</h2><p className="text-xs text-muted-foreground">{count} {count === 1 ? 'unidad comercial' : 'unidades comerciales'}</p></div>
    <div>
      <div ref={list} role="region" aria-label="Artículos del pedido" aria-describedby={layout.scrollable ? 'cart-scroll-hint' : undefined} tabIndex={layout.scrollable ? 0 : -1} className="max-h-[min(18rem,40dvh)] overflow-y-auto overscroll-contain rounded-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2">
        <ul className="divide-y" aria-label="Artículos del pedido">{pricing.lines.map(line => <OrderLine key={line.key} line={line} />)}</ul>
      </div>
      {layout.scrollable && <p id="cart-scroll-hint" className="mt-2 text-xs text-muted-foreground">Deslizá para ver todos los artículos. También podés usar las teclas de desplazamiento.</p>}
    </div>
    <div aria-live="polite" className="space-y-4 border-t pt-5 break-words">
      <CartPricingLabel pricingType={pricing.effectivePricingType} />
      <dl className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm"><dt>Subtotal de mercadería</dt><dd className="font-medium tabular-nums">{pricing.effectiveSubtotal === null ? 'Pendiente de verificación' : formatCurrency(pricing.effectiveSubtotal)}</dd></div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm"><dt>{delivery === 'Retiro en el local' ? 'Retiro' : 'Envío'}</dt><dd className="text-muted-foreground">{delivery === 'Envío a domicilio' ? 'A coordinar' : delivery ? 'Sin costo de envío' : 'Elegí la entrega'}</dd></div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-t pt-4"><dt className="font-semibold">Total de mercadería</dt><dd className="text-2xl font-bold tracking-tight tabular-nums">{pricing.effectiveSubtotal === null ? 'Pendiente de verificación' : formatCurrency(pricing.effectiveSubtotal)}</dd></div>
      </dl>
      <CartPricingStatus pricing={pricing} variant="compact" />
    </div>
    {delivery === 'Envío a domicilio' && <p className="text-xs text-muted-foreground">El costo de envío se coordina aparte por WhatsApp.</p>}
    <button type="button" onClick={event => onEditCart(event.currentTarget)} className="min-h-11 w-full rounded-xl border border-primary px-4 py-3 text-sm font-semibold text-primary hover:bg-accent/30 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2">Editar carrito</button>
  </section>
}
