import { storefrontContent } from '@/content/storefront-content'
import type { CheckoutPreferences } from '@/features/whatsapp/types/whatsapp.types'

// Small decorative SVGs avoid shipping every weight of five new icon families in the eager cart route.
const iconPaths = {
  location: <><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  truck: <><path d="M2 5h12v12H2zM14 9h4l4 5v3h-8" /><circle cx="6" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></>,
  bank: <><path d="m3 8 9-5 9 5H3ZM3 21h18M5 11v7m7-7v7m7-7v7" /></>,
  cash: <><rect x="2" y="5" width="20" height="14" rx="2" /><circle cx="12" cy="12" r="3" /><path d="M5 9h1m12 6h1" /></>,
  external: <path d="M7 17 18 6M7 6h11v11" />,
}
function CheckoutIcon({ kind }: { kind: keyof typeof iconPaths }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-primary" aria-hidden="true">{iconPaths[kind]}</svg>
}

const cardClass = 'min-w-0 space-y-5 rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:p-6'
const optionClass = 'flex min-h-16 min-w-0 cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm transition-colors focus-within:outline-2 focus-within:outline-ring focus-within:outline-offset-2 motion-reduce:transition-none'
const selectedClass = (selected: boolean) => selected ? 'border-primary bg-accent/30 ring-1 ring-primary' : 'border-border bg-card hover:bg-muted/30'

export function CheckoutPreferencesFields({ preferences, onChange }: {
  preferences: CheckoutPreferences; onChange: (value: CheckoutPreferences) => void
}) {
  const store = storefrontContent.physicalStore
  return <>
    <section className={cardClass}>
      <fieldset aria-describedby={preferences.delivery ? 'delivery-help' : undefined} className="space-y-5">
        <legend className="text-lg font-semibold">Método de entrega</legend>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {(['Retiro en el local', 'Envío a domicilio'] as const).map(delivery => {
            return <label key={delivery} className={`${optionClass} ${selectedClass(preferences.delivery === delivery)}`}>
              <input className="size-4 shrink-0 accent-primary" type="radio" name="delivery" required checked={preferences.delivery === delivery} onChange={() => onChange({ ...preferences, delivery })} />
              <CheckoutIcon kind={delivery === 'Retiro en el local' ? 'location' : 'truck'} />
              <span className="min-w-0 font-medium">{delivery}</span>
            </label>
          })}
        </div>
        {preferences.delivery && <p id="delivery-help" className="text-sm text-muted-foreground">{preferences.delivery === 'Envío a domicilio' ? 'Costo de envío a coordinar por WhatsApp' : preferences.delivery ? 'Coordinamos el retiro por WhatsApp.' : 'Elegí una modalidad de entrega para continuar.'}</p>}
      </fieldset>
      {preferences.delivery === 'Retiro en el local' && <a href={store.mapsHref} target="_blank" rel="noopener noreferrer" className="flex min-h-16 min-w-0 items-center gap-3 rounded-xl bg-muted/40 p-4 text-sm hover:bg-accent/40 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2">
        <CheckoutIcon kind="location" />
        <span className="min-w-0"><span className="block font-medium">{store.address}, {store.city}</span><span className="mt-1 block text-primary underline underline-offset-4">Ver en Google Maps</span></span>
        <span className="ml-auto"><CheckoutIcon kind="external" /></span>
      </a>}
    </section>
    <section className={cardClass}>
      <fieldset className="space-y-4">
        <legend className="text-lg font-semibold">Método de pago</legend>
        <p className="text-sm text-muted-foreground">Opcional. Lo coordinamos por WhatsApp.</p>
        {(['Transferencia', 'Efectivo'] as const).map(payment => {
          return <label key={payment} className={`${optionClass} ${selectedClass(preferences.payment === payment)}`}>
            <input className="size-4 shrink-0 accent-primary" type="radio" name="payment" checked={preferences.payment === payment} onChange={() => onChange({ ...preferences, payment })} />
            <CheckoutIcon kind={payment === 'Transferencia' ? 'bank' : 'cash'} /><span className="min-w-0 font-medium">{payment}</span>
          </label>
        })}
        {preferences.payment && <button type="button" className="min-h-11 text-sm text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring" onClick={() => onChange({ ...preferences, payment: undefined })}>Sin preferencia de pago</button>}
      </fieldset>
    </section>
  </>
}
