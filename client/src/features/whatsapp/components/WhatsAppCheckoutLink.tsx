import { useEffect, useRef, useState } from 'react'
import type { PricingType } from '@/shared/types/pricing'
import type { WhatsAppCheckoutItem } from '../types/whatsapp.types'
import { getWhatsAppCheckoutHref } from '../utils/whatsapp-checkout'
export type CheckoutPreparation = { href?: string; reason?: string; isCurrent?: () => boolean }
export function WhatsAppCheckoutLink({ items, pricingType = 'RETAIL', onCheckout, prepare }: {
  pricingType?: PricingType; items: readonly WhatsAppCheckoutItem[]; onCheckout?: () => void
  prepare?: (signal: AbortSignal) => Promise<CheckoutPreparation>
}) {
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState('')
  const [fallback, setFallback] = useState<CheckoutPreparation>()
  const controller = useRef<AbortController | null>(null), pendingWindow = useRef<Window | null>(null)
  useEffect(() => () => { controller.current?.abort(); pendingWindow.current?.close() }, [])
  if (!items.length) return null
  const href = prepare ? undefined : getWhatsAppCheckoutHref(items, pricingType)
  async function finalize() {
    if (!prepare || busy) return
    setBusy(true); setNotice('Verificando toda la propuesta antes de abrir WhatsApp…'); setFallback(undefined)
    controller.current = new AbortController()
    let popup: Window | null = null
    try {
      popup = window.open('about:blank', '_blank')
      if (popup) { popup.opener = null; popup.document.title = 'Verificando propuesta'; const meta = popup.document.createElement('meta'); meta.name = 'referrer'; meta.content = 'no-referrer'; popup.document.head.append(meta); popup.document.body.textContent = 'Verificando precio y disponibilidad…' }
      pendingWindow.current = popup
      const result = await prepare(controller.current.signal)
      if (controller.current.signal.aborted) { popup?.close(); return }
      if (!result.href || result.isCurrent?.() === false) { popup?.close(); setNotice(result.reason ?? 'La propuesta cambió. Revisala antes de continuar.'); return }
      if (popup && !popup.closed) { popup.location.replace(result.href); pendingWindow.current = null; onCheckout?.(); setNotice('Se abrió la consulta. El mensaje no se envía automáticamente.') }
      else { setFallback(result); setNotice('El navegador bloqueó la nueva pestaña. Podés abrir la consulta verificada desde el enlace.') }
    } catch { popup?.close(); setNotice('No pudimos verificar la propuesta. Reintentá antes de continuar.') }
    finally { pendingWindow.current = null; setBusy(false) }
  }
  const classes = 'inline-block min-h-11 rounded-lg bg-primary px-5 py-3 text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4 disabled:opacity-50'
  return <div className="space-y-3 rounded-xl border bg-muted/30 p-5">
    {prepare ? <button type="button" className={classes} onClick={() => void finalize()} disabled={busy}>{busy ? 'Verificando propuesta…' : 'Finalizar compra por WhatsApp'}</button>
      : href ? <a className={classes} onClick={onCheckout} href={href} target="_blank" rel="noopener noreferrer">Finalizar compra por WhatsApp<span className="sr-only"> (abre en una nueva pestaña)</span></a>
        : <button type="button" disabled className={classes}>Finalizar compra por WhatsApp</button>}
    {fallback?.href && <a href={fallback.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline" onClick={event => {
      if (fallback.isCurrent?.() === false) { event.preventDefault(); setFallback(undefined); setNotice('La verificación venció o cambió la selección. Volvé a finalizar para actualizarla.') } else { onCheckout?.(); setFallback(undefined) }
    }}>Abrir consulta verificada</a>}
    {notice && <p role="status" className="text-sm">{notice}</p>}
    <p className="text-sm text-muted-foreground">Cliente, precio final, stock conjunto y entrega se confirman en Cajora. La web no reserva productos ni envía el mensaje automáticamente.</p>
  </div>
}
