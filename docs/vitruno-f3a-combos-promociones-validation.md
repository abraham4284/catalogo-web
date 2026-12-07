# VITRUNO — F3-A: combos, promociones y descubrimiento

Fecha: 2026-12-07, Argentina. Implementación y validación local completas; sin publicación ni promoción Git.

## Base, contrato y alcance

- Rama comprobada `dev`, árbol inicialmente limpio. HEAD base `c75099677cd9ff6dcc865d0fa629ffef0263c34f`.
- Master remoto revalidado: `f9b86ce26dacf496e9688fa47aa8c98755ffdd6d`. Ambos comparten árbol `9323298a3218cb9ea5f5ef4d9d67e20aa98348db`; no fue necesario cambiar de rama.
- Contrato contrastado con rutas, tipos, public-commercial.service y server/docs/commercial-pricing.md de Cajora en `08b2436bc9b5d7bf7cf0e5ade9b12308c7c1dd9c`, y con GET locales reales. Se consultó el contexto de transferencia disponible en Downloads, subordinando su alcance general a F3-A: carrito mixto/Decimal.js siguen fuera de esta entrega.
- Frontend configurado: `http://localhost:3000/api/public`. Interfaz real de desarrollo disponible en `http://localhost:5173`. No se infirió una API productiva del estado de Railway ni se consultaron rutas privadas, Customers o ventas.
- Sin dependencias nuevas, cambios en Cajora/SQL/hosting/Cloudflare, env files, Git de escritura, PR, ventas ni mensajes enviados.

## Resultado funcional y resumen del diff

| Área | Implementación |
| --- | --- |
| Frontera Catalog | Producto conserva maestros/galería/richContent y añade promociones por tier y metadata temporal. Promoción inválida se normaliza a null sin romper el producto. Tipos de producto continúan inferidos desde Zod, sin duplicación manual en catalog.types.ts. |
| Combos | Schemas y consultas de listado/detalle en Catalog reutilizan cliente HTTP y normalización de errores. Envelope sin message admitido solo para combos; detalle directo. Query estricta page/limit/search, búsqueda por nombre hasta 150 y slug hasta 160. Sin categorySlug ni búsqueda global de ofertas. |
| Precios | ProductPrices, cards, ficha y destacado respetan jerarquía vigente. Mayorista visible solo con política habilitada y maestro válido; tachado y descuento pertenecen al mismo tier activo, sin recalcular ni elegir automáticamente el precio más bajo. price sigue siendo alias maestro, no fuente de promoción. |
| Acciones | Productos con oferta aplicable consultan por WhatsApp; no usan Agregar al carrito con un importe distinto. Precio/tier/nombre, composición del combo y confirmación comercial explícitos; configuración y encoder existentes, sin IDs, costos, depósitos ni eventos de venta. Última guarda de vigencia al hacer clic bloquea enlaces vencidos. |
| Home | Consulta independiente de hasta cuatro combos. Título y Ver todos solo después de confirmar al menos uno; vacío oculta la sección y error ofrece retry sin afectar productos. Orden ocho productos + categorías + cuatro conservado. |
| Descubrimiento | /combos con búsqueda/paginación URL, loading/empty/error/retry, cancelación y protección de resultados obsoletos; /combos/:slug con acceso directo, breadcrumb, modo comercial explicado y componentes enlazados a productos. |
| Presentación combo | Imagen propia o Combo sin imagen, incluso si falla la descarga; capacidad estimada, agotado conservado, precios backend sin recomponer desde componentes. eligible no acredita condición del visitante. Precios null no se vuelven $0; ahorro se muestra una sola vez, sin descontarlo otra vez. |
| Navegación/SEO | Entrada Combos en navegación compartida, rutas lazy y prefetch de módulo. Canonical/OG de combo y noindex en estados no disponibles; listado agregado al sitemap. No se introdujo SSR ni ofertas mayoristas en JSON-LD de productos: SEO de producto conserva su contrato minorista maestro. |
| Carrito | Único cambio: aviso en CartPage aclarando precios de catálogo y consultas separadas. Dominio, política AMOUNT/QUANTITY, snapshots, persistencia v5 y checkout anteriores permanecen intactos. |

Archivos principales nuevos: shared/commercial (schema, reloj, hooks y contador), shared/api/inflight, Catalog bundle.schemas/useBundles/BundleCard/bundle-validity, pages/combos, HomeBundles, composición de consulta de oferta y utilidades/componentes comerciales de WhatsApp. Se adaptaron API/hooks/precios/consumidores de Catalog, navegación/router/SEO, fallback de ProductImage y tests. Documentación de esta tarea: únicamente tasks, project-state y este informe; sin Markdown de PR o F3-B.

## Vigencia, cancelación y caché

La recepción del DTO validado se registra en WeakMap, fuera de los datos persistidos. La hora comercial es asOf de servidor más tiempo monotónico transcurrido, no Date.now del comprador. Inicio inclusivo y fin exclusivo; sin asOf confiable no se afirma una oferta. Una promoción también debe corresponder al maestro del mismo tier.

Un único ticker por documento actualiza consumidores, pausa con la página oculta y limpia timer/listeners al desaparecer el último suscriptor. Los propietarios de recursos registran fronteras endsAt/nextPriceChangeAt y programan el próximo despertar sin un intervalo por card. Contadores requieren showCountdown y fin válido/vigente, con role=timer y aria-live=off para evitar anuncios continuos.

Al cruzar una frontera se retira el precio/CTA promocional antes de esperar la red y se revalida la fuente. Fallo muestra error/retry, sin conservar la oferta vencida como confirmada. Foco y retorno de visibilidad revalidan; se comparten solo solicitudes simultáneas con cancelación por consumidor, nunca respuestas terminadas. Una frontera ya procesada no genera reintentos automáticos sin límite; retry/foco permiten volver a consultar. El enlace comprueba nuevamente vigencia local en el clic; la consulta pide confirmación final al operador, no garantiza un precio ni una venta.

Se retiró la reutilización de snapshots comerciales de merchandising: destacado y relacionados obtienen datos actuales, con consulta acotada de nueve relacionados en lugar de reutilizar precios/stock de la antigua caché. No hay consulta masiva de todas las ofertas ni fanout de detalles por card. Home añade un GET de combos limitado a cuatro. Publicaciones futuras fuera de los resultados de una página se descubren en una nueva consulta, no por polling.

API real local: Cache-Control:no-store en los cinco recursos consultados. HTML dev: HTTP 200 y Cache-Control:no-cache; es shell SPA, sin precios embebidos del negocio. No se añadió SW, CDN, persistencia de promociones o caché de respuestas. La persistencia histórica del carrito maestro se conserva por alcance. **No se verificaron reglas de Cloudflare ni headers de producción**: no hay configuración acreditada de ese entorno en el repositorio revisado, y no se cambió ninguna variable/regla remota.

## Ejecuciones y matriz de aceptación

Ejecutadas desde client; conteos reales de la revisión final:

| Validación | Estado | Evidencia/alcance |
| --- | --- | --- |
| node --test tests/commercial-discovery.test.cjs | PASS | 11/11: legacy/fail-closed, independencia por tier, reloj/límites, countdown, UI de precios, schemas de combos, mensajes, dedupe/cancelación, envelope/status y ticker único/cleanup. |
| node --test tests/*.test.cjs | PASS | 173/173, cero fallas/cancelados/skips; incluye regresiones mayoristas, carrito/revalidación, analytics/consentimiento, WhatsApp, SEO, galería y navegación existentes. |
| npm run lint | PASS | Exit 0, sin diagnósticos. |
| npm run build | PASS | TypeScript estricto y Vite, sin warnings; 511 módulos. Build normal final sin editar .env. Principal 471.50 kB/gzip148.22, CSS61.85/gzip10.89; rutas nuevas lazy. No se presenta como medición de Core Web Vitals. |
| git diff --check | PASS | Sin errores de whitespace; avisos de conversión LF/CRLF no son fallas. |
| GET local real, schemas de producción | PASS | Negocio, productos limit12, producto detalle, combos limit4 y combo detalle: 200/200/200/200/200, todos no-store. Unidad/precios/stock de producto consistentes y misma identidad de combo. |
| Ofertas por tier | PASS | Fixtures retail solo, wholesale solo, ambas con finales distintos, wholesale apagado/null y contrato viejo; retail menor que wholesale no cambia de tier; no doble descuento. Negocio real ofreció solo wholesale en Aceite Karseell Premium. |
| Contadores/expiración | PASS | Tests de inicio/fin exactos y monotónico; navegador con Date.now=0 sigue mostrando hora del servidor. Producto y combo vencen, falla revalidación 503 y desaparece CTA/precio ofertado; retry recupera. Foco + visibilidad simultáneos producen una consulta de detalle en el caso comprobado. |
| Modos y condiciones de combos | PASS | Fixtures FIXED_PRICE/AUTO_RETAIL/AUTO_WHOLESALE, WHOLESALE_REQUIRED, CUSTOMER_QUALIFICATION_REQUIRED, AUTO_RETAIL_ABOVE_WHOLESALE, null, ahorro, agotado e imágenes ausentes. La API real consultada solo contenía AUTO_WHOLESALE; no se cambiaron campañas para forzar los otros modos. |
| UI con fixtures | PASS | Home/listado/detalle/producto en 320/375/390/768/1440, sin overflow ni errores JS; búsqueda, paginación y Atrás, canonical, 404 distinto de 503, retry, vacío distinto de fallo independiente de Home, teclado básico y enlaces de componentes. |
| UI con Cajora real | PASS | Edge aislado sobre localhost:5173 en 375/1440: Home y combos reales, ficha directa, oferta real de producto, WhatsApp preparado y condición estimada. Sin interceptar API ni errores JS/red. No se enviaron mensajes ni agregaron combos. |
| Carrito y medición | PASS | Fixture agrega producto sin oferta y conserva v5/producto, sin idBundle. Ofertas/combos no muestran botón de agregado ni disparan Purchase/InitiateCheckout. Suite de consentimiento/analytics existente correcta; no se modificó instrumentación. |
| Android/iOS/Safari físicos, red móvil y lector de pantalla | PENDIENTE | Solo Edge automatizado y comprobación semántica/teclado básica; no se acreditan dispositivos o accesibilidad exhaustiva. |
| API/HTML de producción, Cloudflare y fallback SPA desplegado | PENDIENTE | URLs directas funcionan con Vite local; eso no verifica el fallback/headers del hosting. Revisar al promover manualmente. |

Contrato local registrado el 2026-12-07 UTC: QUANTITY con mínimo 3 devuelto por Cajora (no hardcodeado en app); promoción mayorista 14155 en el primer producto; tres combos publicados, uno con capacidad cero. Nombres/stock/precios son snapshots observados y pueden variar. No se consultaron DB ni políticas privadas. Galería, richContent, encargos/anticipo 30%, catálogo/búsqueda/categorías y FAQ quedan cubiertos por las regresiones existentes; Maps se bloqueó en el harness y solo se conserva su estructura, no se revalida el servicio externo.

Durante desarrollo se corrigieron errores de sintaxis/encoding y separación de exports detectados por build/lint. Las pruebas existentes detectaron pérdida de normalización de AbortError al introducir dedupe: se corrigió el adaptador. El test SEO se actualizó para incluir la nueva ruta real, manteniendo las aserciones previas; no se omitieron fallas. Los tropiezos de selectores en el harness no se reportan como defectos de la aplicación. Los resultados de la tabla corresponden a las ejecuciones finales.

## Evidencia y límites operativos

Artefactos fuera del repositorio, en `C:/Users/Abrah/.codex/visualizations/2026/10/01/01a0f4d0-0ee0-7c52-8453-0a514659d862/`:

- f3a-local-http.cjs/json: GET reales, schemas y headers mínimos.
- f3a-smoke.cjs/json: fixtures de modos/tiers/vigencia/red, cinco anchos, 101 requests GET a lo largo de múltiples navegaciones del smoke, no polling permanente.
- f3a-real-browser.cjs/json: interfaz con API real, 375/1440 y cero pageerrors/fallos de red.
- f3a-tests.log y f3a-commercial-tests.log: suite completa y focalizada.
- f3a-combo-*, f3a-product-* y f3a-real-combo-*/f3a-real-product-*: capturas inspeccionadas para móvil/escritorio. El navegador usa almacenamiento aislado y consentimiento rechazado.

F3-A queda implementada y validada localmente, sin bloquear funcionalidad solicitada por insuficiencia del contrato. No es aprobación automática de producción: el propietario registra/promueve por dev → qa → master y comprueba headers, API real configurada, enlaces directos y dispositivos al publicar. No se reutiliza automáticamente la excepción de riesgos aceptada para la liberación F3 anterior.

## Exclusivo de F3-B

Carrito discriminado PRODUCT/BUNDLE, migración/persistencia de ese modelo, integración completa de promociones y vigencias al cálculo monetario, Decimal.js con precisión/redondeo acordes a Cajora, calificación mayorista de compra mixta, revalidación conjunta y WhatsApp/checkout unificados. F3-A no implementa quote/checkout públicos, login, cupones, descuentos privados, reservas ni ventas automáticas.
