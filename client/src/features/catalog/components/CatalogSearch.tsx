import { useState, type FormEvent } from 'react'
import type { CatalogCategory } from '../types/catalog.types'
import { validateCatalogSearch } from '../utils/catalog-search'
import { ActiveCategoryChip } from './ActiveCategoryChip'

type CatalogSearchProps = {
  id?: string
  search?: string
  categorySlug?: string
  categories?: readonly CatalogCategory[]
  onSearch: (value: string) => void
  onRemoveCategory?: () => void
}

export function CatalogSearch({ id = 'catalog-search', search = '', onSearch, categorySlug, categories = [], onRemoveCategory }: CatalogSearchProps) {
  const [submitError, setSubmitError] = useState<string>()
  const urlValidation = validateCatalogSearch(search)
  const error = submitError ?? (urlValidation.valid ? undefined : urlValidation.message)
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('search')
    const result = validateCatalogSearch(typeof value === 'string' ? value : '')
    setSubmitError(result.valid ? undefined : result.message)
    if (result.valid) onSearch(result.value)
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="space-y-3 rounded-xl border bg-muted/30 p-4 sm:p-6">
      <label htmlFor={id} className="text-sm font-medium">Buscar productos o categorías</label>
      <div className="flex flex-wrap gap-2">
        <input key={search} id={id} name="search" type="search" maxLength={150} defaultValue={search} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} placeholder="Ej. auriculares, perfumes, cargadores..." className="min-h-11 min-w-0 flex-1 basis-40 rounded-lg border bg-background px-3 py-2 focus-visible:outline-2 focus-visible:outline-ring" />
        <button type="submit" className="min-h-11 rounded-lg bg-primary px-5 py-2 text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">Buscar</button>
        {search && <button type="button" onClick={() => { setSubmitError(undefined); onSearch('') }} className="min-h-11 px-3 py-2 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">Limpiar búsqueda</button>}
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-foreground">{error}</p>}
      {onRemoveCategory && <ActiveCategoryChip categorySlug={categorySlug} categories={categories} onRemove={onRemoveCategory} />}
    </form>
  )
}
