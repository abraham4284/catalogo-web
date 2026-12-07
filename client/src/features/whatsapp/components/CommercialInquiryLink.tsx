import { getCommercialInquiryHref } from '../utils/whatsapp-commercial-inquiry'

export function CommercialInquiryLink({ message, children, verify, onContact }: { message: string | undefined; children: string; verify?: () => boolean; onContact?: () => void }) {
  const href = getCommercialInquiryHref(message)
  return href ? <a href={href} onClick={event => { if (verify && !verify()) { event.preventDefault(); window.dispatchEvent(new Event('commercial-revalidate')) } else onContact?.() }} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">{children}</a>
    : <p className="text-sm text-muted-foreground">La consulta por WhatsApp no está disponible. Visitá Contacto.</p>
}
