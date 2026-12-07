import { BundleCommerceActions } from '@/app/compositions/BundleCommerceActions'
import { Link } from 'react-router-dom'
import { useBundles } from '@/features/catalog/hooks/useBundles'
import { BundleGrid } from '@/features/catalog/components/BundleCard'

export function HomeBundles() {
  const state = useBundles(1, '', 4)
  if (state.status === 'loading') return <div aria-label="Consultando combos" className="grid grid-cols-2 gap-4 md:grid-cols-4">{[1, 2, 3, 4].map(n => <div key={n} className="aspect-square rounded-lg bg-muted motion-safe:animate-pulse" />)}</div>
  if (state.status === 'error') return <div className="text-sm text-muted-foreground"><p>No pudimos consultar los combos. Los productos siguen disponibles.</p><button type="button" className="min-h-11 underline" onClick={state.retry}>Reintentar combos</button></div>
  if (!state.data.items.length) return null
  return <section aria-labelledby="home-bundles" className="space-y-5 rounded-2xl border border-primary/15 bg-accent/25 p-3 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="home-bundles" className="text-2xl font-semibold">Combos especiales</h2><Link to="/combos" className="inline-flex min-h-11 items-center underline">Ver todos los combos</Link></div>
    <p className="text-sm text-muted-foreground">Combinaciones seleccionadas. Consultá precio, condiciones y disponibilidad por WhatsApp.</p>
    {state.refreshing && <p role="status" className="text-xs text-muted-foreground">Actualizando precios…</p>}
    {state.refreshError && <p role="status" className="text-sm text-muted-foreground">No pudimos actualizar los combos. <button type="button" className="min-h-11 underline" onClick={state.retry}>Reintentar</button></p>}
    <BundleGrid items={state.data.items} renderActions={bundle => <BundleCommerceActions bundle={bundle} />} />
  </section>
}
