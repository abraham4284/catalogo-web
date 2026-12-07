# VITRUNO — Ajustes de UX comercial posteriores a F3-B

Fecha: 2026-12-07 (Argentina). Una entrega correctiva local en `dev`; promoción manual `dev → qa → master`.

## Base y alcance

HEAD inicial `6cc43858422f0bcee61da9a71ec992d5cae3b969`, rama `dev`, árbol inicialmente limpio. Coincide con la base dev indicada por el propietario. No se infirió que master contenga F3-A/F3-B ni se modificaron referencias remotas. Prompt e imágenes del propietario usados como especificación/referencia de jerarquía; identidad VITRUNO conservada, sin copiar contenido ni marca de USA Import.

Sin dependencias, cambios a package/lock, backend, contratos HTTP, DB, campañas, env files, hosting, Git de escritura, PR remoto ni mensajes enviados.

## Cambios por responsabilidad

| Archivos/componentes | Resultado |
| --- | --- |
| `BundleCard`, `BundlePrices`, `BundleCommerceActions`, `HomeBundles`, `BundleDetailPage` | Card compacta con imagen, título acotado, cantidad total de artículos, precios por tier, una condición comercial, vigencia y CTA dentro del article. Sin enlace h-full, mt-auto ni lista de componentes en cards. Dos columnas móviles, tres md/cuatro xl; agotados con consulta alternativa. Composición íntegra en detalle/carrito. Home conserva máximo cuatro combos y destaca Combos especiales. |
| `ProductCard`, `ProductCardImage`, nuevo `ProductPromotionBadge`, `ProductPrices`, `CommercialCountdown` | Pill sobre esquina superior izquierda; stock/última unidad pasan al borde inferior derecho para evitar colisión. Porcentaje de backend consistente con el precio original/efectivo del mismo tier, comparación Decimal con tolerancia de 0,01 puntos porcentuales. Dos promos muestran OFERTAS; wholesale deshabilitado no se anuncia. Reloj destacado en detalle con días/h/min/s, mismo ticker/asOf; plazos iguales se reúnen en un bloque y distintos se distinguen por tier. Sin urgencia si showCountdown=false. |
| Nuevo `bundle-existence.store`, `StoreRoute`, `StoreHeader`, `StorePanels`, `StoreLayout`, `StoreFooter` | Fuente compartida de existencia, GET abortable limit=1, dedupe y solo booleano/estado en memoria, nunca precios. Listados sin búsqueda actualizan ese hecho con totalRecords; búsquedas vacías no ocultan navegación global. Cero confirmado oculta links sin huecos; agotado publicado cuenta, error conserva acceso. Acento/icono de regalo en navegación principal y móvil, sin consultas de cuatro combos por ruta. |
| `CartPage`, `CartSummary`, `WhatsAppCheckoutLink`, `whatsapp-message`, `whatsapp-checkout`, tipos WhatsApp y copy público | Pago opcional efectivo/transferencia, entrega obligatoria retiro/envío, sin selección inicial. Preferencias locales, sin HTTP ni costo de envío agregado; reset al vaciar. Mensaje breve con cantidades, unitarios/subtotales, total y opciones actuales; sin composición, jerga técnica ni Cajora. Sigue usando configuración/encoder existentes. |
| `prepare-cart-whatsapp`, `useCartCatalogRevalidation`, metadatos efímeros del store | Preparación síncrona sobre verificación coordinada ANTES del clic. Enlace nativo wa.me con target/rel seguros; sin about:blank ni GET al finalizar. Guarda síncrona en clic/auxclick revoca selección, fuentes, política, revisión, cantidades, vigencia y antigüedad. |
| `useCommercial`, `useBundles`, páginas de combos | Foco requiere ausencia real y antigüedad o frontera relevante; focus/visibility se coalescen. Refresh conserva cards y muestra estado discreto; error recuperable con retry, 404 retira detalle. Vencimientos siguen retirando ofertas y bloqueando acciones. |

`pricing.ts` solo cambia una advertencia pública para retirar la marca del proveedor. No cambia cálculo AMOUNT físico maestro, QUANTITY UNIT, selección RETAIL/WHOLESALE, redondeo, stock, descuentos, migraciones ni persistencia v6. `cart.store` agrega únicamente verifiedAt/verifiedSelectionRevision efímeros; partialize sigue persistiendo items. Preferencias no son pagos, pedidos registrados ni información personal.

## Verificación anticipada y confianza

- Máximo 60.000 ms desde la verificación, medidos con performance.now; fechas exclusivas y nextPriceChangeAt conservan sus guardas anteriores y pueden revocar antes.
- En carrito se reutilizan fuentes actuales o se verifica antes de habilitar. Temporizador renueva al vencer, sin solicitudes mientras el documento esté oculto; recuperación de foco/visibilidad mantiene actualización acotada.
- Editar cantidades recalcula importes en memoria y revoca el enlace inmediatamente. Una espera de 300 ms agrupa una ráfaga en una ronda coordinada, sin requests por pulsación ni cambios silenciosos de cantidades.
- Cambios de precio/composición/stock/política requieren el reconocimiento explícito existente. Error bloquea salida y conserva selección. Preferencias modificadas invalidan la captura anterior sin refetch.
- Un href copiado fuera de la aplicación no constituye un quote reservado. La API pública no ofrece reserva ni garantía transaccional. La navegación nativa mantiene el manejo normal de nuevas pestañas de cada navegador; la prueba acredita apertura del destino interceptado, no comportamiento de bloqueadores o WhatsApp nativo físicos.
- InitiateCheckout se emite una vez al accionar el enlace válido; guardas fallidas no lo emiten. AddToCart, consentimiento y ausencia de Purchase se conservan.

## Resultados de validación

| Gate | Resultado real |
| --- | --- |
| `node --test tests/*.test.cjs` | PASS: 202/202, cero fallos/cancelados/skipped. Nueve pruebas nuevas de UX; casos previos adaptados al nuevo contrato de presentación, sin borrarlos. |
| `npm run lint` | PASS, exit 0. |
| `npm run build` | PASS, TypeScript y Vite; sin warnings. Build final con configuración local normal, sin ID Pixel de fixture. |
| `git diff --check` | PASS. |
| Edge aislado sobre build local | PASS: 320/375/390/768/1024/1440. Cards y carrito sin overflow, CTA dentro de article, nombres/importes largos, 1/20 componentes, uno/dos tiers, fallback de imagen y agotados. |
| Promos/detalle | Badge retail/wholesale/dual, wholesale deshabilitado, porcentaje inconsistente, showCountdown=false, fin exclusivo y días cubiertos por pruebas; detalle responsive y expiración comprobados en browser. |
| Checkout | Entrega requerida, pago opcional, preferencias sin GET, enlace directo sin GET ni window.open programático, un InitiateCheckout con Pixel simulado. Una navegación wa.me interceptada, sin red real al canal. |
| Frescura / errores / storage | Renovación de 60s comprobada con reloj de browser; cantidades agrupadas, revisión, dos pestañas, 503/retry, 404 y reset de preferencias comprobados. Guardas síncronas también tienen pruebas focalizadas. |
| Escape / refresh | En navegador: Escape y focus/visibility sin ausencia no navegan, no multiplican GET ni reemplazan el nodo de la primera card. Refresh explícito lento/503 mantiene ese nodo y permite retry. Prueba de hook cubre recuperación tras ausencia/60s y cleanup. |
| Cajora local real | GET públicos HTTP 200/no-store. 6 productos físicos, QUANTITY mínimo dinámico 3, candidato 83.500, total efectivo WHOLESALE 82.755. UI real 375/1440, imágenes reales en cards, selección PRODUCT+BUNDLE v6. Enlace preparado e inspeccionado sin abrir/enviar WhatsApp. |

Diagnóstico de Escape: no se reprodujo una recarga de documento. El código anterior refrescaba incondicionalmente ante focus/visibility y retry reemplazaba success por loading, desmontando la grilla. Se corrigieron esas dos causas verificables; no se atribuye a Escape una navegación no observada.

Performance: una consulta ligera compartida de existencia por montaje del shell, sin fanout de detalles en cards. Se mantienen Home limitada a cuatro combos, listado separado de productos y lazy routes. El script integral completo recorrió varias rutas/estados y dos pestañas: sus GET acumulados son evidencia del escenario, no polling. Build principal final aproximadamente 494 kB bruto/155 kB gzip; CSS aproximadamente 64/11 kB. No se promete CLS cero ni rendimiento medido en red móvil física.

## Evidencias locales

Directorio de artefactos: `C:/Users/Abrah/.codex/visualizations/2026/10/01/01a0f4d0-0ee0-7c52-8453-0a514659d862/`.

- `post-f3b-tests.log`: suite completa final.
- `post-f3b-smoke.cjs/json`: navegador con fixtures, seis anchos, simulación de consentimiento/Pixel y WhatsApp interceptado. Se compiló temporalmente con ID Pixel ficticio solo en el entorno del proceso; SDK interceptado, sin modificar .env. Luego se ejecutó build normal.
- `post-f3b-combos-{ancho}.png`, `post-f3b-cart-{ancho}.png`, `post-f3b-product-{375,1440}.png`: capturas de fixtures inspeccionadas.
- `post-f3b-real-local.cjs/json`, `post-f3b-real-cart-{375,1440}.png`, `post-f3b-real-combos-{375,1440}.png`: API/UI local real, capturas inspeccionadas.
- Se usó servidor estático temporal del build para evitar interferencia de la extensión local Console Ninja; servidores del propietario no fueron detenidos ni reconfigurados.

## QA manual y límites

- [ ] Propietario: revisar/promover manualmente dev → qa y comprobar los datos/configuración de ese entorno.
- [ ] Android/iOS/Safari físicos: teclado, safe areas, apertura nativa/bloqueadores y regreso desde WhatsApp, sin enviar consulta real.
- [ ] Antes de master: revisar hosting/Cloudflare/fallback SPA y los pendientes históricos de seguridad. Auditoría de F3-B documentaba 27 hallazgos del árbol existente; no se ejecutó audit fix ni se agregaron dependencias aquí.

No se declara producción validada ni se crea F3-C. Rollback funcional conserva contrato v6; si se vuelve más atrás a v5 rige el riesgo de descarte de carrito ya documentado en F3-B.

## Texto del único PR conceptual dev → qa

Título: `fix(storefront): simplificar combos, ofertas y finalización por WhatsApp`

Las tarjetas de combos dejaban huecos y separaban el CTA; finalizar abría una pestaña vacía y repetía GET. Esta corrección compacta cards, destaca ofertas y temporizadores reales, comparte visibilidad de Combos y prepara el enlace WhatsApp después de verificar dentro del carrito. Agrega preferencias de pago/entrega sin pagos online; el mensaje conserva únicamente líneas comerciales, total y opciones actuales. El clic abre directamente wa.me con guarda síncrona; revalidación en segundo plano conserva contenido.

Validación: 202 tests, lint/build/diff check, seis anchos, dos pestañas, vencimientos/errores/renovación, Pixel simulado y Cajora local real. Motor mayorista y persistencia v6 conservados. Pendientes hosting y dispositivos físicos. Creación, promoción y publicación manuales del propietario.


## Refinamiento visual de oferta limitada — misma entrega, 2026-12-07

El propietario pidió aproximar más la jerarquía a su segunda captura: franja compacta horizontal, no un bloque alto con contador alineado a la izquierda. CommercialCountdown featured ahora coloca reloj y «¡OFERTA LIMITADA!» a la izquierda, dígitos blancos en cápsulas violetas a la derecha, separadores y unidades debajo; móvil permite wrap y días conserva su espacio. Se reutilizan ticker y guardas, sin modificar fechas. PromotionDiscountBadge sólido compartido aparece junto al importe efectivo/original del mismo tier y sobre la imagen principal vía slot de ProductGallery/ProductDetail. Cards conservan el badge compartido con mayor peso visual. Paleta VITRUNO y privacidad preservadas, sin HOT/fuego ni urgencia ficticia.

Archivos de este refinamiento: CommercialCountdown.tsx, ProductPromotionBadge.tsx, ProductPrices.tsx, ProductGallery.tsx, ProductDetail.tsx y expectativas visuales de commercial-ux.test.cjs. El resto del trabajo pendiente en dev de la entrega previa se conservó.

Gates repetidos: 202/202 tests, lint/build exit0 y diff check. Navegador Edge aislado sobre frontend localhost:5173/API localhost:3000 con Aceite Karseell Premium, seis anchos (320/375/390/768/1024/1440), sin overflow ni errores de aplicación. Altura del bloque real: 95px desde 768 y 143px en móviles; badge visible en galería y junto al precio. Solo GET, sin WhatsApp abierto. El primer intento del script usaba limit100 rechazado por el backend; se corrigió a24. Un error inicial de initScript accediendo a localStorage del iframe se resolvió limitando el setup al frame principal; ejecución final limpia.

Evidencias en el mismo directorio de artefactos: offer-visual-tests.log, offer-visual-browser.cjs/json, offer-visual-timer-{ancho}.png y offer-visual-product-{375,1440}.png; captura desktop inspeccionada. No se agregaron dependencias ni se cambió lógica comercial o persistencia.
