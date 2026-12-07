# VITRUNO F3-B — Carrito mixto, precios efectivos y WhatsApp unificado

Fecha: 2026-12-07, Argentina. Implementación y gates funcionales locales completos; preparación para QA manual, sin promoción ni despliegue.

## Base y límites

- Rama dev y árbol limpio comprobados antes de editar. Base: `8e2b937f0c469dd243d00a3efd9efdf3691c1290`, árbol `a94420f0427530aefcf5820eb2039e2f83b08936`, coincidente con la base F3-A indicada por el propietario.
- Se leyó F3-A y se contrastaron los helpers `pos-pricing.ts` y `pricing.ts` de Cajora en `08b2436bc9b5d7bf7cf0e5ade9b12308c7c1dd9c`. AMOUNT se calcula por demanda física agregada y maestro mayorista, con redondeo por producto; el precio comercial del combo es independiente.
- Solo GET públicos de negocio, productos y combos. No existe ni se inventó quote público. Sin Customers, credenciales, alta mayorista, pedidos, reservas, SQL, stock modificado, ventas, backend, Cloudflare, Railway o variables de hosting.
- Única dependencia nueva: decimal.js 10.6.0. El diff del lockfile agrega solo esa entrada y su referencia; no se ejecutó audit fix ni se actualizaron otras versiones.
- No se ejecutaron operaciones Git de escritura ni se crearon PR remotos. Promoción manual dev → qa → master a cargo del propietario.

## Diseño final y archivos

| Responsabilidad | Cambios principales |
| --- | --- |
| Modelo y estado | Cart schemas/types/store/storage: unión PRODUCT/BUNDLE, clave kind:ID, v6 en catalogo-web-cart, revisión comercial separada de revisión de cantidades y estado de verificación efímero. |
| Cálculo único | Cart domain/pricing, physical-demand y cart-identity; shared/utils/commercial-money usa Decimal.clone precision60/ROUND_HALF_UP y límite monetario de Cajora 9e12. UI y WhatsApp reciben las mismas líneas efectivas. |
| Contrato reutilizado | Bundle schema público extraído a shared/commercial/bundle.schema; Catalog conserva exports, query/envelopes y validaciones anteriores. Cart admite referencias incompletas pendientes sin relajar el DTO público. |
| Composición | catalog-cart-snapshot, cart-catalog-revalidation, useCartCatalogRevalidation y useStorefrontPricing. StoreRoute monta un único coordinador para header, panel y página; sin fetching en componentes visuales de Cart. |
| Acciones y UI | ProductCommerceActions y nuevo BundleCommerceActions sustituyen la transición F3-A. Se eliminan ProductOfferInquiry/useProductOffers sin consumidores. Cards, Home y fichas de combos reciben acciones por composición, sin imports de app dentro de Catalog. |
| Presentación | AddToCartButton genérico, CartItemRow, CartSummary, CartPreview, CartPricingStatus, CartPage y header/layout: componentes desplegables, precios efectivos/originales, totales pendientes explícitos, cantidades comerciales y condición estimada. |
| WhatsApp | prepare-cart-whatsapp verifica antes de construir URL final. Builder/tipos aceptan producto/combo y composición informativa. WhatsAppCheckoutLink reserva pestaña vacía, espera verificación, cierra ante fallo/cambio y tiene recuperación si el popup se bloquea. |
| Medición | meta-pixel conserva consentimiento; productos mantienen IDs existentes y combos usan bundle:ID. AddToCart solo después de incremento real, Contact separado y InitiateCheckout solo al abrir consulta verificada. Nunca Purchase. |
| Pruebas/docs | Nueva suite integrada cart-commercial y helper de runtime; adaptación de pruebas previas a v6, condición estimada y coordinación global. tasks/project-state y decisión F3-B actualizados; este es el único informe nuevo. |

### Persistencia y confianza

v3/v4/v5 válidos migran a PRODUCT conservando ID, slug, cantidad y referencias válidas. v3 transforma price en priceSale y no inventa mayorista. v3/v4 sin unidad conservan null; v5/v6 pueden conservar la unidad histórica **solo como referencia**. Toda hidratación establece pendingVerification=true en memoria, elimina metadata/promociones y exige GET vigente; el motor no habilita mayorista ni importes cobrables por esa referencia, incluso si se invoca sin contexto adicional.

El marcador de confianza no se persiste. Tampoco se guardan política verificada, físicos enriquecidos, tier, total, ahorro, asOf, promociones ni confirmación de ofertas. Los bundles conservan identidad/presentación/composición, pero sus prices persistidos son null/no elegibles hasta revalidar. No se convierten precios ausentes en cero. Líneas corruptas con identidad/cantidad recuperables permanecen pendientes; las no recuperables se descartan individualmente, no borran la selección válida. Versiones futuras desconocidas y JSON ilegible se rechazan. Duplicados del mismo kind/ID o kind/slug se deduplican; PRODUCT y BUNDLE con el mismo ID coexisten.

Se corrigió un problema encontrado en el smoke: borrar la unidad histórica durante rehidratación generaba otra escritura comercial y hacía revalidar a la pestaña original. Mantener la referencia y revocar confianza con estado efímero permite comparar almacenamiento canónico sin ecos. La prueba final observa una sola ronda receptora (un bundle y su único producto distinto) y ninguna ronda por incrementar en la pestaña activa; después de esperar no aparecen loops.

### Dinero y calificación

La demanda física agrega por idProduct sueltos + componentes × cantidad de combos. Un mismo SKU se obtiene una sola vez por ronda y sus cantidades se suman, sin cobrar componentes por separado ni omitir contribuciones repetidas. QUANTITY cuenta solo UNIT; AMOUNT suma maestro wholesale × demanda agregada, redondeado a dos decimales por producto antes de sumar. El mínimo inactivo no impone otra condición. El visitante sigue siendo anónimo: cumplir el criterio produce una estimación pública, no credenciales de Customer.

Para WHOLESALE se exigen política válida/habilitada, criterio alcanzado, físicos conocidos con unidad canónica y maestro mayorista válido, y precio elegible de todas las líneas. La promoción se aplica una sola vez al tier seleccionado, con la misma base y vigencia confiable; una oferta retail más barata no cambia silenciosamente el tier y genera advertencia. Bundles usan exclusivamente prices[tier].effectivePrice; no recomponen precio con ofertas de componentes ni restan savings otra vez.

AUTO_WHOLESALE puede agregarse provisionalmente. Si falta precio aplicable, toda la propuesta queda pendiente, sin total parcial presentado como final ni WhatsApp habilitado. Ahorros sin referencia comparativa válida no se inventan: no se muestra un Ahorrás $0 cuando falta retail del combo; se informa solo el ahorro explícito conocido. Los importes inválidos/fuera de rango se vuelven no cotizables, no NaN ni total parcial. Stock conjunto por producto se contrasta con la demanda agregada; capacidades públicas separadas no prueban una solución simultánea por depósito, por lo que siempre se pide confirmación en Cajora.

### Revalidación y apertura final

El coordinador obtiene negocio, combos distintos y productos distintos seleccionados (incluidos componentes obtenidos de la definición vigente). Máximo cuatro GET de recursos simultáneos más negocio; máximo 100 líneas y 100 físicos distintos. Comparte únicamente trabajo HTTP concurrente mediante la infraestructura F3-A; no conserva respuestas como caché de precios. No hay N+1 al mostrar cards ni requests por pulsación de cantidad. Una selección persistida sí requiere enriquecer sus productos al abrir la aplicación.

asOf + performance.now y ticker compartido F3-A controlan fin exclusivo y nextPriceChangeAt; al vencer se retira el precio no verificable, se bloquea continuación y se vuelve a consultar. Foco/visibilidad y retry revalidan. AbortSignal, revisión comercial, revisión de selección, intento y fingerprints rechazan respuestas obsoletas sin perder cantidades editadas durante una lectura compatible. Un error de negocio/producto/combo se conserva como fallo; no equivale a ausencia confirmada de oferta.

Antes de abrir WhatsApp se hace una ronda pública nueva. Si cambia precio, unidad, composición, política o stock, se muestran cambios y se exige Revisé los cambios de la propuesta. El requisito persiste a través de reintentos y foco; no se confirma solo por recargar fuentes. No se usa un texto construido antes del cambio. Un fallback preparado tiene vigencia máxima de 15 s y guarda de selección, política, físicos, vigencia y condición; si algo difiere se invalida. No se envía el mensaje automáticamente ni se limpia el carrito por abrirlo.

## Gates ejecutados

| Gate | Estado | Resultado comprobado |
| --- | --- | --- |
| Suite integrada nueva | PASS | 19 casos de cart-commercial: tiers/ofertas, combos, demanda física, Decimal, persistencia, errores, concurrencia, carreras, WhatsApp y recuperación de referencias. |
| Suites focalizadas actualizadas | PASS | 39/39 en cart-commercial + cart-revalidation-lifecycle + analytics + whatsapp. |
| node --test tests/*.test.cjs | PASS | 193/193; cero fallas, cancelados o skips. Base F3-A 173; se agregan 20 tests netos y se conservan/adaptan regresiones anteriores. |
| npm run lint | PASS | Exit 0, sin diagnósticos. |
| npm run build | PASS | TypeScript estricto y Vite: 515 módulos, sin warnings. Build normal final, .env sin modificaciones. Principal 484.74 kB/gzip152.53; no se afirma una mejora de Core Web Vitals. |
| git diff --check | PASS | Sin errores de whitespace. |
| Smoke Edge con fixtures | PASS | 320/375/390/768/1440, teclado, composición desplegable, header/SideCart/página coherentes y sin overflow ni pageerrors. |
| Dos pestañas | PASS | Cantidades sincronizadas, una ronda receptora acotada, sin HTTP en cada incremento ni bucles de storage/revalidación. |
| Lectura y UI local reales | PASS | Cajora localhost:3000/api/public y VITRUNO localhost:5173, sin interceptar API ni mutaciones. Capturas 375/1440, selección PRODUCT+BUNDLE y persistencia v6. |
| Hosting/Cloudflare/producción y equipos físicos | PENDIENTE | No certificados. QA local no acredita deploy, CORS productivo ni Android/iOS/Safari reales. |
| Auditoría npm del árbol existente | PENDIENTE | npm audit --json --package-lock-only informa 27 hallazgos: 16 moderate, 10 high, 1 critical (cross-spawn). Ninguno en decimal.js. Otras versiones del lockfile permanecen intactas; resolver/triage de esta deuda antes de producción, sin audit fix en esta entrega. |

### Matriz comercial comprobada

- PRODUCT sin oferta, retail-only, wholesale-only y ambas; mismo tier, sin doble descuento, retail inferior a wholesale con warning; expiración y fin exclusivo. Foco y límite temporal retiran precios no confiables.
- FIXED_PRICE/AUTO_RETAIL/AUTO_WHOLESALE, precio null/no elegible, WHOLESALE_REQUIRED, CUSTOMER_QUALIFICATION_REQUIRED y AUTO_RETAIL_ABOVE_WHOLESALE. Precio de combo tomado del DTO; ahorro informativo, stock cero, cambios y 404/503 bloquean según corresponda.
- Colisión PRODUCT:1/BUNDLE:1, múltiples SKU, componentes repetidos, 1 combo de 3 UNIT, 2 sueltos + 1 componente, exclusión KG y revocación al reducir/eliminar. Masters faltantes o componente 503 impiden desbloqueo falso.
- AMOUNT bajo/igual/sobre mínimo físico. Fixture: 3 componentes de maestro wholesale 10 califican con mínimo 30 aunque el combo se venda a 25; mínimo 31 deja AUTO_WHOLESALE pendiente. Otra prueba usa oferta de componente a 1 y combo a 2, pero candidato maestro 150, no 2 ni 3.
- Decimal: 0.335 × 3 redondea a 1.01 por línea; límites, cantidades inválidas, precios ausentes y overflow no producen un total cotizable inventado. Persistencia v3/v4/v5/v6, datos parciales inválidos, cambios UNIT/KG, caída de stock, vaciado y respuestas fuera de orden cubiertos.
- WhatsApp de producto/combo con nombre, cantidad, precio efectivo, subtotal y composición por combo sin cargo adicional. Encoding único, sin costos/depósitos/IDs. Popup simulado normal/bloqueado, fallback obsoleto invalidado, precio cambiado impide abrir y selección editada durante verificación impide usar otro mensaje.
- Pixel simulado: AddToCart bundle:1 solo por adición real; InitiateCheckout una vez al abrir la consulta verificada, no al reservar pestaña ni ante fallo/precio cambiado. Contact namespaced y consentimiento comprobados; ningún Purchase.
- Regresiones de Home 8+categorías+4, catálogo, búsqueda/paginación, combos, detalle/canonical/breadcrumb, galería/richContent, encargos 30/70, navegación y privacidad/consentimiento pasan. Maps se bloqueó en el harness y no se certificó el servicio remoto; no se alteró su integración.

## Evidencia con Cajora real

El escenario local seleccionó Combo Belleza + Aceite Karseell Premium. Configuración leída: QUANTITY con mínimo 3, sin hardcodearlo en la implementación. Se enriquecieron 6 productos físicos distintos. Candidato a maestros mayoristas: **83500**; total efectivo WHOLESALE estimado: **82755**, compuesto por combo **68600** y producto con oferta **14155**. El total y el candidato tienen responsabilidades distintas.

La verificación independiente con Decimal de la demanda física coincidió con el motor. Se ejecutaron 19 GET en el script (descubrimiento, primera verificación y verificación final), todos 200/no-store. La URL WhatsApp fue construida e inspeccionada en Node sin abrirla. En navegador real solo se agregaron selecciones al almacenamiento aislado; no se pulsó el WhatsApp final ni se modificó stock/DB.

Artefactos fuera del repo, en `C:/Users/Abrah/.codex/visualizations/2026/10/01/01a0f4d0-0ee0-7c52-8453-0a514659d862/`:

- f3b-tests.log, f3b-focused.log y f3b-commercial.log: ejecuciones automáticas; el último focal completo es f3b-focused (39/39).
- f3b-smoke.cjs/json: fixtures, cinco anchos, dos pestañas, popup/Pixel simulados y 105 GET a lo largo del smoke; no polling permanente.
- f3b-real-local.cjs/json: GET y carrito contra API real, sin interceptar datos ni abrir WhatsApp.
- f3b-cart-320/375/390/768/1440.png y f3b-real-cart-375/1440.png: capturas inspeccionadas.
- f3b-npm-audit.json: hallazgos existentes informados por npm. No equivale a una auditoría de seguridad integral.

## Riesgos, QA manual y reversión

F3-B queda terminada para revisión manual dev → qa; no se propone una fase de desarrollo F3-C. No se certifica producción: falta smoke del despliegue real, dispositivos/red móvil y revisión de la deuda de dependencias. No se hereda automáticamente la excepción de liberación aceptada para una entrega anterior.

Checklist del propietario para el PR dev → qa:

- [ ] Revisar diff y versiones; confirmar que solo decimal.js se agrega al grafo.
- [ ] En QA/configuración autorizada: agregar producto y combo, revisar candidato físico vs total, cambiar cantidades, reload, dos pestañas y cambios de política/composición/stock.
- [ ] Verificar WhatsApp final sin enviar: tier estimado, precios/subtotales/total y composición sin doble cobro; precio cambiado exige revisión.
- [ ] Revisar consentimiento/Pixel, móvil real/teclado, rutas directas y hosting/CORS/no-store de API, HTML y Cloudflare antes de promover a master.
- [ ] Triar/mitigar auditoría npm y comprobar una revisión desplegada recuperable antes de publicar.

**Rollback:** un frontend anterior v5 puede ignorar/vaciar un carrito v6 y sobrescribirlo en una mutación posterior. No se promete migración descendente ni recuperación de selecciones de visitantes. Conservar copia privada del estado de prueba y revisión del despliegue previo antes de ensayar reversión manual; comprobar retención/acceso al mecanismo real del hosting. No revertir DB/SQL ni inventario por este cambio de frontend. Ninguna reversión o promoción fue ejecutada por Codex.
