import { XIcon } from '@phosphor-icons/react/dist/csr/X'
import type { CatalogCategory } from '../types/catalog.types'

type ActiveCategoryChipProps = {
  categorySlug?: string
  categories: readonly CatalogCategory[]
  onRemove: () => void
}

export function ActiveCategoryChip({ categorySlug, categories, onRemove }: ActiveCategoryChipProps) {
  if (!categorySlug) return null
  const category = categories.find(({ slug }) => slug === categorySlug)
  return <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
    <span>{category ? 'Buscando en:' : 'Filtro de categoría activo:'}</span>
    <button type="button" onClick={onRemove} aria-label={`Quitar filtro de categoría${category ? ` ${category.name}` : ''}`} title={category?.name ?? 'Categoría seleccionada'} className="inline-flex min-h-11 min-w-11 max-w-full items-center gap-2 rounded-full bg-accent px-3 text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2">
      <span className="min-w-0 truncate">{category?.name ?? 'Categoría seleccionada'}</span><XIcon size={14} aria-hidden="true" className="shrink-0 text-primary" />
    </button>
  </div>
}
