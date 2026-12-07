import { useState } from 'react'
import type { MouseEvent } from 'react'
export type CheckoutPreparation = { href?: string; reason?: string; isCurrent?: () => boolean }
export function WhatsAppCheckoutLink({ prepared, onCheckout, onStale }: {
  prepared: CheckoutPreparation; onCheckout?: () => void; onStale: () => void
}) {
  const [notice, setNotice] = useState('')
  function guard(event: MouseEvent<HTMLAnchorElement>) {
    if (!prepared.isCurrent?.()) { event.preventDefault(); setNotice('La verificación cambió o venció. Estamos actualizando tu carrito.'); onStale(); return }
    setNotice('El mensaje no se envía automáticamente.'); onCheckout?.()
  }
  const classes = 'inline-flex min-h-11 max-w-full items-center justify-center rounded-lg bg-primary px-5 py-3 text-center text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4 disabled:opacity-50'
  return <div className="space-y-3 rounded-xl border bg-muted/30 p-5">
    {prepared.href ? <a className={classes} href={prepared.href} target="_blank" rel="noopener noreferrer" onClick={guard} onAuxClick={event => { if (event.button === 1) guard(event) }}>Finalizar compra por WhatsApp<span className="sr-only"> (abre en una nueva pestaña)</span></a>
      : <button type="button" disabled className={classes}>Finalizar compra por WhatsApp</button>}
    <p role="status" className="text-sm">{notice || (prepared.href ? 'Precios y disponibilidad verificados' : prepared.reason)}</p>
    <p className="text-xs text-muted-foreground">Confirmamos la disponibilidad y coordinamos tu compra por WhatsApp.</p>
  </div>
}
