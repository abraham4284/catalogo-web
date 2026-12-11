export type CatalogSearchValidation = { valid: true; value: string } | { valid: false; message: string }

// Cajora checks trimmed length before collapsing internal whitespace.
export function validateCatalogSearch(input = ''): CatalogSearchValidation {
  const trimmed = input.trim()
  if (trimmed.length > 150) return { valid: false, message: 'La búsqueda no puede superar 150 caracteres. Acortá el texto para continuar.' }
  const value = trimmed.replace(/\s+/g, ' ')
  if (value && value.split(' ').length > 8) return { valid: false, message: 'Podés buscar hasta 8 términos. Quitá alguna palabra para continuar.' }
  return { valid: true, value }
}
