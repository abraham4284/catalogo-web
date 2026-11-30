# F1 — AMOUNT/QUANTITY y unitType — 2026-11-29

Implementación y QA local terminadas en dev. **Gate de QA remoto pendiente**: no se proporcionó el dominio completo; /api/public/catalog identifica la ruta pero no el entorno. No se declara F1 validada contra QA/producción. El propietario informó SQL/rollout sincronizados; aquí no se ejecutó SQL, no se consultó DB ni se desplegó Cajora.

## Contrato y estrategia

WholesalePolicy contiene wholesaleEnabled, wholesaleQualificationType AMOUNT/QUANTITY y ambos mínimos nullable. Se valida solo el mínimo activo: importe finito positivo (además utilizable en centavos) o cantidad entera positiva segura. El mínimo inactivo no condiciona el descuento. Pricing inválido, incompleto o de tipo desconocido se normaliza a null dentro del negocio, manteniendo navegación minorista. Sin fallback a AMOUNT ni al criterio inactivo.

UNIT/KG/GRAM/LITER/METER se validan desde un único schema compartido, tanto list/detail como carrito. Campo de producto ausente/inválido se normaliza conscientemente a null: el producto sigue disponible para retail, nunca se supone UNIT. El dominio bloquea QUANTITY si alguna unidad es desconocida.

El cálculo sigue siendo puro y mantiene el redondeo monetario por línea y el alias wholesaleCandidate (siempre importe). Se añaden candidatos monetario y de unidades separados, tipo activo, mínimos/faltantes, policyValid y banderas de validez. QUANTITY suma quantity de UNIT, no líneas ni cantidades KG/GRAM/LITER/METER. Ambos modos requieren todos los precios mayoristas válidos; el carrito entero es WHOLESALE o RETAIL. Overflow no produce importes NaN visibles ni checkout habilitado.

## Persistencia y carreras

Cart v5 conserva unitType y snapshots fuente, sin guardar tier/totales/progreso. v3 preserva price como priceSale y asigna mayorista null; v4 conserva ambos precios. Ambas versiones conservan identidad, selección y cantidades válidas. Al hidratar cualquier versión, incluido v5, unitType pasa a null hasta reconciliación: el valor histórico no es una prueba actual. No se destruye la selección para migrar ni se imputa UNIT.

ProductCommerceActions, mapper y hasSameSnapshot incluyen unitType. Revalidar usa identidad id/slug y una huella de campos comerciales (unidad, precios, stock, disponibilidad y presentación), sin quantity. Rechaza respuestas si la identidad/huella actual cambiaron; después de reconciliar publica estado contra la huella nueva. El checkout permanece bloqueado durante cambios/reintento/fallos. Modificar cantidad sola no vuelve a pedir productos.

Se incorpora un listener storage a nivel de composición para el carrito, con cleanup. Cambios reales de otra pestaña se rehidratan y vuelven a verificar si alteran la huella. Un helper compara snapshots v5 normalizados para ignorar ecos idénticos. No se agregan listeners de scroll, timers, polling ni dependencias.

## HTTP real comprobado (local, no QA remoto)

Base: http://localhost:3000/api/public/catalog. Los tres GET devolvieron HTTP 200 y se parsearon con los schemas nuevos:

```json
{
  "wholesaleEnabled": true,
  "wholesaleQualificationType": "QUANTITY",
  "wholesaleMinimumAmount": 50000,
  "wholesaleMinimumQuantity": 3
}
```

El importe 50000 permanece en la respuesta, pero no condiciona QUANTITY. Listado page=1&limit=12: doce unitType UNIT. Primer ejemplo idProduct=93, slug=aceite-karseell-premium; detalle del mismo slug devolvió UNIT coincidente. Las otras unidades se probaron con fixtures, no se afirma que existan productos reales de cada tipo en ese entorno.

Evidencia wholesale-local-http.json incluye base, fecha UTC, estados 200, policy y los productos públicos consultados, sin credenciales. No se validó QA remoto, CORS desplegado ni persistencia DB a partir de estos GET. Para cerrar ese gate hace falta el dominio QA y repetir negocio/listado/detalle.

## Pruebas automáticas

Baseline: 148 pruebas, 147 pasan y falla whatsapp.test.cjs por saludo esperado con emoji 👋 frente al saludo vigente sin emoji. No se modificó ese test ni mensaje.

Después: node --test tests/*.test.cjs: 162 pruebas, 161 pasan, únicamente la misma falla previa. Suites relacionadas (catalog, cart, pricing, wholesale visual/info y los dos archivos nuevos): 104/104 correctas. npm run lint y npm run build correctos desde client; TypeScript estricto, sin paquetes nuevos. git diff --check correcto.

| Caso | Resultado comprobado |
| --- | --- |
| QUANTITY 3 con 1/2 UNIT | RETAIL, faltante 2/1 |
| QUANTITY 3 con 3 del mismo SKU | WHOLESALE completo |
| 2 UNIT A + 1 UNIT B | WHOLESALE |
| 2 UNIT + cantidades KG/GRAM/LITER/METER | RETAIL; solo cuenta 2 |
| 3 UNIT + otra unidad conocida y todos con mayorista | WHOLESALE en todas las líneas |
| Una línea sin mayorista | Todo RETAIL, sin progreso engañoso |
| Unidad missing/null/lowercase/desconocida | No desbloquea QUANTITY |
| Mínimos dinámicos 1/4/7 | Califica exactamente con el valor recibido |
| AMOUNT 49999.99/50000/50000.01 | RETAIL/WHOLESALE/WHOLESALE |
| Mínimo activo null/0/negativo/NaN/infinito; cantidad fraccionaria/no segura | RETAIL; schema de policy no válido, negocio navegable |
| Mínimo inactivo null/inválido; wholesale apagado | Sin criterio adicional; RETAIL si apagado |
| Mismos items con AMOUNT/QUANTITY | Recalcula con una sola regla, sin AND/OR |
| v3/v4/v5 hidratados | Cantidad/precio conservados, unidad pendiente, no QUANTITY indebido |
| Reconcile UNIT→KG | Conserva cantidad y revoca wholesale cuando corresponde |
| Respuesta vieja/cambio de snapshot/AbortSignal | Ignorada, checkout pendiente hasta verificación vigente |
| Error de verificación/retry | No continúa con snapshot sin validar; retry puede habilitar |
| Cantidad editada con snapshot igual | Sin nuevo request de producto |
| Progreso/ARIA | Singular/plural, unidad/dinero y porcentaje 0–100 correctos |
| WhatsApp | Tier y totales se toman de las mismas líneas del resumen |
| Overflow | RETAIL seguro, totales finitos de presentación y checkout bloqueado |
| Stock insuficiente/on_order | Checkout bloqueado; no se alteran encargos 30/70 |
| Persistencia inválida/llena/no disponible | Mantiene protecciones existentes; no inventa unidades |

Las pruebas de lifecycle ejecutan el hook real con fronteras controladas, no copias del algoritmo. Las suites anteriores se adaptaron para declarar AMOUNT explícitamente y esperar unitType/Cart v5. No se maquilló la regresión heredada de WhatsApp.

## Smoke de navegador

Edge headless, build preview aislado 5175 con fixtures; no se tocaron servidores ni datos del usuario. Viewports 320/375/390/1440, sin overflow:

- QUANTITY 2/3 muestra Te falta 1 unidad y compra minorista. Incrementar a 3 cambia resumen, side cart y mensaje WhatsApp a mayorista (48000), sin request de detalle adicional.
- Cambiar la respuesta de negocio a AMOUNT y recargar el mismo carrito de 3 unidades/candidato 48000 mantiene retail, mínimo 50000 y faltante 2000. Se comprueba derivación desde API actualizada al cargar, no actualización instantánea desde backend sin pedir la política. El business store conserva su TTL/deduplicación y no hace polling.
- 2 UNIT + 1 KG no alcanza cantidad. Falta de mayorista en una línea suprime progreso y aplica retail a todas.
- v4 con 3 unidades y respuesta retrasada 900 ms: no hay checkout ni desbloqueo durante loading; respuesta KG conserva quantity=3 y escribe v5 con KG, manteniendo retail.
- Fallo de detalle 503 bloquea; reintento habilita solo tras verificar. Stock reducido y cambio a on_order bloquean checkout. Policy inválida permite checkout retail con productos verificados.
- Dos pestañas del mismo contexto: cambio de cantidad en una se refleja en la otra. Se observa exactamente una revalidación adicional; después de esperar no aparecen más peticiones en bucle.
- Capturas de progreso y estado desbloqueado en cuatro anchos inspeccionadas. Sin errores JavaScript observados. No se enviaron mensajes WhatsApp ni se crearon pedidos.

## UI y comunicación

Progreso y aria-valuetext usan dinero solo en AMOUNT y unidades en QUANTITY. Sin un mayorista en todas las líneas o unidades fiables, no se sugiere un porcentaje falso. La FAQ explica ambas reglas y excluye peso/volumen/longitud del contador, sin monto fijo ni condiciones por categoría. Conserva CTA de ayuda y añade acceso desde la pregunta del cliente ya mayorista para identificarlo en Cajora. No se resuelve Customer.pricingTier en localStorage/cookies. Encargos y anticipo quedan intactos. La estructura de Home, filtros, cards, breadcrumbs, footer y Contacto no se rediseñó.

## Requests y build

Con fixtures equivalentes, Inicio y Catálogo conservan tres solicitudes iniciales (negocio/categorías/productos, limit 12/24). La revalidación de carrito sigue siendo una petición por producto, concurrente; quantity no añade requests. Cambios externos reales de snapshot sí vuelven a verificar por seguridad.

Baseline normal: principal 329.02 kB/gzip102.77, ProductCommerceActions 114.34/38.08, jsx-runtime 110.95/37.24. Después, Vite reagrupa el antiguo chunk ProductCommerceActions dentro del principal: aprox. 447.31/141.14 y jsx-runtime111.18/37.34, sin ese chunk separado. Suma comparable de esos tres bloques: 554.31→558.49 kB (+4.18); gzip178.09→178.48 (+0.39). No interpretar el crecimiento aislado del principal como 118 kB de código nuevo. CSS permanece 61.33 kB/gzip10.81. Módulos492→495, sin dependencias nuevas. Cifras del build de fixture; config normal final se ejecuta también sin editar .env.

Una medición posterior local dio CLS 0.002004 en Inicio y Catálogo; no hay baseline de CLS tomado en esta tarea, ni RUM/p75/LCP/INP productivos. No se afirma mejora de Core Web Vitals. El smoke no sustituye red móvil/Safari ni equipos físicos.

## Archivos y responsabilidades

- shared/types/pricing.ts y nuevos schemas/product-unit.ts, schemas/wholesale-policy.ts, utils/wholesale-policy.ts: contrato y validación.
- catalog/schemas/catalog.schemas.ts, types/catalog.types.ts, ProductPrices.tsx: frontera pública y copy estable.
- app/compositions/catalog-cart-snapshot.ts, ProductCommerceActions.tsx, cart-catalog-revalidation.ts, useCartCatalogRevalidation.ts: propagación y verificación.
- cart/schemas/cart.schemas.ts, types inferidos, store/cart.store.ts, store/cart.storage.ts, index.ts y app/StoreRoute.tsx: persistencia v5 y sincronización.
- cart/domain/pricing.ts, utils/wholesale-progress.ts, CartPricingStatus.tsx, CartSummary.tsx y pages/cart/CartPage.tsx: cálculo, UI y gate.
- content/storefront-content.ts: FAQ y reconocimiento por WhatsApp.
- Tests adaptados: analytics/cart/catalog/pricing/wholesale-info/wholesale-visual; nuevos wholesale-dynamic y cart-revalidation-lifecycle.
- Documentación: tasks/project-state/design/architecture/decisions y este informe.

Los tipos CartItem/AddCartItemInput siguen inferidos desde Zod, por eso cart.types.ts no necesitó duplicar campos. No se modificaron Cajora, Sales, Customers, stock, contratos de checkout, número ni composer de WhatsApp.

## Evidencia y pendientes

Directorio C:/Users/Abrah/.codex/visualizations/2026/10/01/01a0f4d0-0ee0-7c52-8453-0a514659d862/:
wholesale-local-http.json, wholesale-dynamic-qa.json, capsule-wholesale-after.json; capturas wholesale-quantity-320/375/390/1440.png, wholesale-unlocked-* y wholesale-amount-*.

Pendientes: dominio QA completo y comprobación pública real de los tres endpoints, smoke desplegado, Android/iOS/Safari/lector de pantalla, y discrepancia heredada de emoji WhatsApp. No se declara DB ni producción validadas. Promoción dev → qa → master manual, sin add/commit/push ni SQL/despliegues.
