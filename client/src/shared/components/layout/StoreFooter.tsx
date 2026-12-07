import { StoreLocationMap } from './StoreLocationMap'
import { Link } from 'react-router-dom'
import { storeNavigation } from './store-navigation'
import { BrandLogo } from '@/shared/components/brand/BrandLogo'

export function StoreFooter({ note, onPrefetchRoute, onCookiePreferences, combosVisible = true }: { combosVisible?: boolean; note: string; onCookiePreferences: () => void; onPrefetchRoute: (href: string) => void }) {
  return (
    <footer className="bg-foreground text-background [--ring:var(--background)]">
      <StoreLocationMap />
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-center gap-4 px-4 py-8 text-center text-sm sm:flex-row sm:flex-wrap sm:justify-between sm:px-6 sm:text-left lg:px-8">
        <div className="flex min-w-0 flex-col items-center gap-2 sm:items-start">
          <BrandLogo className="w-52 lg:w-56" />
          <p className="mx-auto max-w-sm leading-relaxed text-background/80 sm:mx-0">{note}</p>
        </div>
        <nav aria-label="Navegación del pie" className="min-w-0">
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 sm:justify-start sm:gap-x-6">
            {storeNavigation.filter(link => combosVisible || link.href !== '/combos').map(({ href, label }) => (
              <li key={href}><Link to={href} onPointerEnter={() => onPrefetchRoute(href)} onFocus={() => onPrefetchRoute(href)} className="inline-flex min-h-11 items-center py-2 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">{label}</Link></li>
            ))}
            <li><Link to="/carrito" className="inline-flex min-h-11 items-center hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">Carrito</Link></li>
          <li><button type="button" onClick={onCookiePreferences} className="min-h-11 py-2 underline focus-visible:outline-2 focus-visible:outline-ring">Preferencias de cookies</button></li>
          </ul>
        </nav>
        <p className="w-full text-xs leading-relaxed text-background/70">
          Desarrollado por{' '}
          <a href="https://abrahamapas.onrender.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-background focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">Abrahamdev</a>
        </p>
      </div>
    </footer>
  )
}
