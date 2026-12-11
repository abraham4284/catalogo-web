# F2.6-B4 — Búsqueda pública y categoría activa

Fecha: 2026-12-11. Implementación frontend local en `dev`; promoción manual `dev → qa → master`.

## Base, contrato y decisión de UX

- Antes de editar: `dev`, working tree limpio, HEAD `34c3333804ba435b9948f6f8229bbb9c0069d343`. No se realizaron escrituras Git.
- Contrastados en lectura los documentos locales de Cajora `docs/contracts.md` §F2.6-A, `docs/f2-6b-vitruno-handoff.md` y `server/src/modules/storefront-app/catalog/validations/catalog.validations.ts`.
- Límite de esa evidencia: el checkout productor está en `dev`; su referencia local `master` aún apunta a `976c0432fde1302610dc865dde4c3596fa9ad708`. No se acredita master remoto vigente, despliegue F2.6 ni DB productiva. No se cambió Cajora, ni se ejecutaron sus suites, SQL o integraciones reales.
- Prevalece la decisión final del propietario sobre el traspaso preliminar: buscar conserva categoría; solo quitar explícitamente la etiqueta cambia a global. No se implementó selector doble ni cambio automático de alcance.
- Cajora conserva autoridad sobre tokens AND, categoría AND texto, ranking, COUNT y paginación. No hay filtro, ranking, fuzzy ni equivalencia de marcas en React.

## Archivos y solución

Rutas de implementación relativas a `client/src/`:

| Archivo | Cambio |
| --- | --- |
| `features/catalog/utils/catalog-search.ts` (nuevo) | Función pura compartida: trim, máximo150 antes de colapsar whitespace y máximo8 tokens. Conserva símbolos, Unicode, acentos y case. |
| `features/catalog/utils/catalog-url.ts` | Sin slice/truncamiento; normaliza términos válidos y conserva íntegros los inválidos para corregirlos. Mantiene search/categoria/page como fuente de verdad. |
| `features/catalog/schemas/catalog.schemas.ts` | Query Zod reutiliza la misma validación antes del HTTP; endpoints y DTO sin cambios. |
| `features/catalog/hooks/useCatalogListing.ts` | Bloquea solo productos si URL inválida; categorías siguen cargando, hooks incondicionales, cancelación/key/refresh preservados. |
| `features/catalog/components/ActiveCategoryChip.tsx` (nuevo) | Una etiqueta compartida por buscador; nombre real, fallback comprensible, título completo, X táctil44px y foco visible. |
| `features/catalog/components/CatalogSearch.tsx` | Chip bajo búsqueda, validación accesible y submit explícito; URL inválida se muestra junto al campo. |
| `features/catalog/components/QuickCatalogSearch.tsx` | Retira categoryRemoved local; X ejecuta búsqueda confirmada sin categoría, nunca el borrador. Errores enlazados al input. |
| `features/catalog/components/CatalogQuickActions.tsx` | Reutiliza cierre/navegación diferida existente; reinicia formulario al cambiar filtros URL y dirige foco a contenido estable al enviar, porque la recarga retira el trigger. Escape sin envío restaura el trigger. |
| `pages/catalog/CatalogPage.tsx` | Pasa categoría/datos al principal, retira categoría con page1 y añade escape global contextual en vacío. Sin cápsula nueva para cero resultados. |

Pruebas: nuevo `client/tests/catalog-search-tokens.test.cjs`; ajustes en `catalog.test.cjs`, `catalog-pagination-scroll.test.cjs`, `catalog-quick-actions.test.cjs`, `wholesale-info.test.cjs`. Actualizados tasks/project-state/architecture y este informe.

### URL inválida y borradores

Una URL de151 caracteres o9 tokens conserva el texto, muestra alerta vinculada mediante aria-describedby/aria-invalid y no hace GET de productos, ni redirige a global. El usuario puede editar/enviar un valor válido o limpiar únicamente search; la categoría sigue visible incluso si categorías carga/falla. Tampoco se renderizan resultados de otra URL ni skeleton indefinido por la consulta bloqueada.

Un borrador inválido en cualquiera de los formularios no cambia URL ni consulta previa. El input conserva maxLength150 como ayuda, pero la frontera valida también URLs/programación. Hasta150/8, un carácter y búsqueda vacía son válidos. Whitespace se normaliza después del límite de longitud, igual que el schema del productor.

### X, limpieza y navegación

Principal: X elimina solo categoria, conserva search confirmado y reinicia page1 inmediatamente. Flotante: utiliza ese mismo search confirmado y onSearch existente; cierra con Base UI y navega una sola vez desde finishClose. Se descarta el borrador sin enviarlo. No queda estado local de categoría divergente.

Limpiar búsqueda conserva categoría; Todos/otra categoría conservan search. Paginación mantiene ambos y usa COUNT backend. En vacío con search+categoría, Buscar en todo VITRUNO requiere clic y elimina solo categoría. Error HTTP mantiene búsqueda/filtros/retry, sin escape automático. Navigate replace de página excedida solo se ejecuta tras éxito válido.

## Comandos y resultados reales

Desde `client/`:

- `node --test tests/catalog-search-tokens.test.cjs tests/catalog-quick-actions.test.cjs tests/catalog-pagination-scroll.test.cjs`: **22/22 PASS** finales.
- Prueba focal más amplia inicial (catalog-search-tokens/catalog/wholesale-info/catalog-quick-actions/catalog-pagination-scroll): **68/68 PASS** antes de añadir la regresión extra de X principal.
- `node --test tests/*.test.cjs`: **233/233 PASS** finales, sin fallos, cancelaciones ni skips; incluye carrito, precios/promos, combos v2, stock, WhatsApp y Pixel.
- `npm run lint`: **PASS** final.
- `npm run build`: **PASS** con código final. Principal505,84kB/gzip158,79kB; CSS67,20kB/gzip11,70kB. Persiste aviso existente de chunk >500kB (base504,33kB).
- `git diff --check`: **PASS**. Git advierte normalización LF→CRLF en algunos archivos; no es error de whitespace. MockTimers experimental de Node es aviso existente de la suite.

Regresiones unitarias ejercitan la frontera Axios real con adaptador simulado, orden backend [8,2]/COUNT73 sin refiltrar, límites antes de colapso, ocho/nueve términos, símbolos literales y Unicode; URL inválida bloqueada con categorías independientes; abort e ignorar respuesta antigua. No realizan red real.

## Navegador y responsive ejecutados

Edge aislado, build local servido temporalmente en127.0.0.1:5181, GET públicos interceptados con fixtures identificadas. Sin acceso a DB/producción ni mensajes WhatsApp. El servidor temporal se cerró; configuración/servidores del propietario sin cambios.

| Tamaño CSS | Resultado |
| --- | --- |
| 320×568,375×812,390×844 | PASS |
| 768×1024,1024×768 | PASS |
| 1280×600,1366×768 | PASS |
| 1440×900,1920×1080 | PASS |
| 1024×480 con reduced motion | PASS; equivalente de espacio reducido, no zoom nativo200% |

En cada tamaño: etiqueta única por buscador, categoría larga sin overflow, target≥44px, cero GET al teclear/abrir cápsula, borrador inválido conserva URL, Enter normaliza texto sin quitar categoría, X flotante descarta borrador y navega tras cerrar, foco queda en contenido estable. Capturas375/1440 revisadas; transición/glass/paleta/grilla conservados.

Smoke principal: **130 GET públicos (67 de productos), cero errores JS**. Verificados: URL151/9 y longitud antes del colapso sin GET de productos; corrección/limpieza, vacío/escape, Back/Forward/refresh, categorías pendientes/503 con fallback, HTTP400/500 y retry, resultados lentos/cambio de término sin datos anteriores, límites150/8, símbolos/acentos/marca, página99→2 sin bucle. Home conserva su listado12 y combos contractVersion2.

Smoke adicional: **15 GET públicos, cero errores JS**; panel Filtrar conserva search al cambiar categoría, X sin texto reinicia listado global, submit flotante conserva categoría y resetea página, Escape sin GET devuelve foco al trigger, dos pestañas mantienen filtros URL independientes.

Las fixtures modelan AND y acentos para probar el consumidor, no acreditan SQL, ranking real ni coincidencias de inventario. No se afirma que Stratech equivalga a Extratech. No se midió p95 ni se usó teclado/dispositivo físico.

Artefactos locales en `C:/Users/Abrah/.codex/visualizations/2026/10/01/01a0f4d0-0ee0-7c52-8453-0a514659d862/`: `f26-b4-smoke.cjs`, `f26-b4-report.json`, `f26-b4-additional.cjs/json`, `f26-main-{375,1440}.png`, `f26-quick-{375,1440}.png`.

## Cierre, límites y rollback

- [x] Categoría conserva alcance, etiqueta accesible en ambos buscadores y X real sin borrador implícito.
- [x] Límites150/8 compartidos, URL inválida sin GET/truncamiento, cero HTTP por tecla.
- [x] Backend conserva ranking/COUNT; recuperación, historial y paginación verificadas.
- [x] Responsive, foco, movimiento reducido, tests/lint/build y documentación completos.
- [x] Sin dependencias/env, Cajora/SQL, combos, pricing/stock, persistencia v6, checkout, WhatsApp, Pixel, Header/Footer ni Home modificados.
- [ ] Propietario: confirmar backend F2.6 desplegado, revisar/promover dev → qa y hacer smoke publicado autorizado antes de master.
- [ ] Android/iOS/Safari físicos, teclado móvil real y zoom nativo200%; emulación no sustituye estas comprobaciones.

Rollback acotado: revertir manualmente la entrega frontend B4 y sus tests/docs al baseline indicado, sin tocar DB/contratos/cart/env. Recuperaría la UX y límites anteriores (incluido truncamiento y X diferida); no requiere migración. No se ejecutó rollback ni Git de escritura, PR o despliegue.

## Commit / PR sugerido dev → qa

**Título:** feat(catalog): integrar búsqueda por tokens y categoría activa removible

Conservar la categoría elegida al buscar y mostrar una etiqueta accesible en los dos buscadores. Quitarla navega a resultados globales con el texto confirmado, tras cerrar la cápsula y sin enviar borradores. Agregar recuperación global en vacío.

Compartir validación150/8 entre UI, URL y schema HTTP, eliminar truncamientos y bloquear consultas inválidas. Preservar ranking/paginación del backend y lógica comercial existente.

Validación:233/233 tests,22/22 focalizados, lint/build y Edge en diez tamaños con fixtures. Aviso >500kB existente. Pendientes smoke publicado/backend F2.6 y dispositivos físicos. Promoción manual por el propietario.
