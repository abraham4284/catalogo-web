import { useState, type FormEvent } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { XIcon } from '@phosphor-icons/react/dist/csr/X'
import type { CatalogCategory } from '../types/catalog.types'
import type { CatalogFilters } from '../utils/catalog-url'
import { validateCatalogSearch } from '../utils/catalog-search'
import { ActiveCategoryChip } from './ActiveCategoryChip'

type QuickCatalogSearchProps = {
  categories: readonly CatalogCategory[]
  filters: CatalogFilters
  onSearch: (value: string, categorySlug?: string) => void
}

export function QuickCatalogSearch({ categories, filters, onSearch }: QuickCatalogSearchProps) {
  const [error, setError] = useState<string>()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('search')
    const result = validateCatalogSearch(typeof value === 'string' ? value : '')
    setError(result.valid ? undefined : result.message)
    if (result.valid) onSearch(result.value, filters.categorySlug)
  }
  return (
    <form role="search" aria-label="Búsqueda rápida" onSubmit={submit}>
      <div className="flex items-center gap-1 sm:gap-2">
        <MagnifyingGlassIcon size={20} aria-hidden="true" className="ml-2 shrink-0 text-muted-foreground" />
        <label htmlFor="quick-catalog-search" className="sr-only">Buscar productos o categorías</label>
        <input id="quick-catalog-search" name="search" type="search" enterKeyHint="search" maxLength={150} defaultValue={filters.search ?? ''} aria-invalid={error ? true : undefined} aria-describedby={error ? 'quick-catalog-search-error' : undefined} placeholder="¿Qué estás buscando?" className="min-h-11 min-w-0 flex-1 rounded-full border-2 border-primary/80 bg-background/95 px-2 text-sm placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring sm:px-3 sm:text-base" />
        <button type="submit" className="min-h-11 rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 sm:px-5">Buscar</button>
        <Dialog.Close aria-label="Cerrar búsqueda" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-ring"><XIcon size={18} aria-hidden="true" /></Dialog.Close>
      </div>
      {error && <p id="quick-catalog-search-error" role="alert" className="px-3 pt-2 text-sm text-foreground">{error}</p>}
      <div className="mt-2 px-3"><ActiveCategoryChip categorySlug={filters.categorySlug} categories={categories} onRemove={() => onSearch(filters.search ?? '', undefined)} /></div>
      {filters.search && <button type="button" onClick={() => onSearch('', filters.categorySlug)} className="min-h-11 rounded-full px-3 text-xs underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Limpiar búsqueda</button>}
    </form>
  )
}
