# Trabajo

## F2.6-B4 — Búsqueda pública y categoría activa — 2026-12-11
- [x] Dev limpio/base34c3333; contrastar contrato F2.6 y validación pública en checkout Cajora solo lectura. Su master local976c043 es anterior; despliegue/master remoto no acreditados.
- [x] Validación pura compartida UI/URL/Zod:150 caracteres antes de colapso y8 tokens, sin slice; URL inválida conserva texto/categoría y no consulta productos.
- [x] Etiqueta accesible compartida, nombre real/fallback y X44px en principal/flotante; mantiene categoría al buscar y texto confirmado al quitarla, sin enviar borradores.
- [x] Navegación tras cierre Base UI y foco estable; limpiar texto/categoría independientemente, filtros/paginación/historial URL y escape global explícito en vacío.
- [x] Backend conserva orden/COUNT/AND; cero GET por tecla/estado visual, abort/dedupe y24 por página preservados. Sin cambios a lógica comercial, Home/nav, dependencias, env o productor.
- [x] 233/233 tests,22/22 focalizados, lint/build/diff check PASS; aviso >500kB existente. Edge con fixtures en diez tamaños y dos pestañas,145 GET públicos totales/cero errores JS.
- [x] Informe único docs/vitruno-f26-b4-busqueda-publica-validation.md, evidencia y commit/PR dev → qa en texto; sin publicación.
- [ ] Propietario: verificar backend F2.6 publicado, promover manualmente dev → qa → master; smoke autorizado, teclado/dispositivos físicos y zoom nativo200% pendientes.

## HOTFIX — Combos permanente en navegación — 2026-12-07
- [x] Comprobar dev limpio antes de editar; base 0e336b88b3504b4fad2c0d80eba1dd14a530916d.
- [x] Diagnóstico: dos fuentes asíncronas escribían exists según totalRecords; cero ocultaba rutas válidas. No se determinó por qué una API real podría responder cero inesperadamente; sin atribución a infraestructura.
- [x] Header, StorePanels y Footer renderizan storeNavigation directamente. Retirar combosVisible de StoreRoute/StoreLayout/props y escritura lateral de useBundles; eliminar bundle-existence.store sin referencias restantes en src.
- [x] Mantener icono, ruta activa, teclado/prefetch, responsive y HomeBundles; contrato v2, precios, skeletons, carrito/WhatsApp/Pixel sin cambios.
- [x] Sustituir prueba del store eliminado por regresión renderizada de enlace único en tres superficies, ruta activa y prefetch; focalizadas commercial-ux 9/9 y suite completa 226/226 PASS.
- [x] npm run lint, npm run build y git diff --check PASS. Avisos existentes: chunk principal 504,33kB/gzip158,22kB (>500kB) y MockTimers experimental de Node en tests.
- [x] Edge/build local con API simulada: 34 comprobaciones, 50 GET, cero errores JS y cero GET limit=1. En 375/1440 enlace durante carga y tras vacío/500/fallo de red abortado/parse inválido; timeout real de cliente 15s en1440. Retry, CUSTOM_PRICES+legacy con precios duales, Home vacía, navegación, recarga/atrás, foco/Escape y ausencia de overflow verificados.
- [x] Evidencia local: C:/Users/Abrah/.codex/visualizations/2026/10/01/01a0f4d0-0ee0-7c52-8453-0a514659d862/hotfix-nav-smoke.cjs y hotfix-nav-report.json. Respuestas simuladas: no se afirma una reproducción del cero inesperado en Cajora real.
- [ ] Propietario: revisar/promover manualmente dev → qa → master y verificar dispositivos físicos/hosting. Sin Git de escritura, dependencias, backend ni despliegue.

## F2.5 — Combos v2, precios duales y skeletons — 2026-12-07
- [x] Negociar contractVersion=2 en lista/detalle y todos sus consumidores, preservar params/dedupe y aceptar cuatro modos, incluyendo CUSTOM_PRICES.
- [x] Separar DTO de red y snapshots v6: históricos/mode:null y cantidades sobreviven, nuevos metadatos no se persisten.
- [x] Mostrar ventaja comercial desde commercialSavings con HALF_UP; minorista sin tachado, sin ahorro interno de tier confundido ni doble descuento.
- [x] Skeletons de ocho cards y detalle, aria/reduced motion, mismos breakpoints y refresh sin desmontar; error/retry/vacío conservados.
- [x] 226/226 tests completos, 38/38 focalizados, lint/build PASS; seis anchos con fixtures y API/UI local real incluyendo CUSTOM_PRICES. Aviso >500kB conservado.
- [x] Informe único docs/vitruno-f25-combos-v2-skeleton-validation.md con evidencia y PR dev → qa manual. Sin Git de escritura, backend, SQL, configuración ni dependencias modificados.
- [ ] Propietario: revisión/promoción dev → qa, dispositivos físicos/red móvil y hosting antes de master; no verificados por pruebas locales.

## F0 — Foundation / repository governance
- [x] AGENTS.md
- [x] Documentación canónica
- [x] Limpieza scaffold
- [x] Estructura base mínima
- [x] Router baseline
- [x] Configuración neutral de UI
- [x] Lint
- [x] Build

## F1 — Application shell
- [x] StoreLayout, Header y Footer
- [x] Routing definitivo inicial y Not Found
- [x] Configuración runtime/env

## F2 — Cajora Public Catalog integration
- [x] HTTP client, schemas Zod, DTO types y catalog API
- [x] Categories, product list y product detail
- [x] Estados error/loading

## F3 — Home + Catalog
- [x] Fetching React para Home y catálogo
- [x] ProductCard y ProductGrid
- [x] Búsqueda y categorías mediante URL
- [x] Paginación
- [x] Estados loading/error/empty
- [x] Home con datos reales
- [x] CatalogPage con datos reales

## F4 — Product Detail + Gallery
- [x] Validación de idProduct y fetching de detalle
- [x] ProductDetail responsive
- [x] Galería con portada y thumbnails
- [x] Estados loading/error/producto no disponible
- [x] Navegación hacia catálogo y categoría
- [x] Corrección de página fuera de rango en catálogo

## F5 — Cart
- [x] Dominio y tipos del carrito
- [x] Zustand + localStorage con validación
- [x] Agregar producto desde detalle
- [x] CartPage y controles de cantidad
- [x] Totales y estado vacío
- [x] Ruta y navegación al carrito

## F6 — WhatsApp checkout handoff
- [x] Configuración pública de número WhatsApp
- [x] Generación pura del mensaje
- [x] Construcción segura de URL wa.me
- [x] CTA desde carrito
- [x] Manejo de configuración ausente
- [x] Pruebas del handoff

## F7 — Responsive / accessibility / performance
- [x] Auditoría responsive de shell y páginas (estructura; navegador sin configuración)
- [x] Navegación por teclado y focus management
- [x] Revisión semántica/ARIA
- [x] Robustez ante contenido largo
- [x] Optimización de requests de categorías
- [x] Revisión de imágenes/CLS y bundle

## F8 — Technical QA
- [x] Auditoría completa de código, arquitectura, configuración y documentación
- [x] Revisión runtime: rutas, filtros, requests/cancelación, galería, carrito y WhatsApp
- [x] Revisión de seguridad y accesibilidad; correcciones comprobadas
- [x] Responsive y teclado en navegador local sin configuración real
- [x] Pruebas de catálogo/carrito/WhatsApp, lint y build
- [x] Informe QA y checklist deployment (`docs/qa-report.md`)
- [ ] Smoke test de backend/hosting reales (posterior al deployment)
- [ ] Auditoría de vulnerabilidades concluyente (endpoint no disponible durante F8)

## F9 — Cajora product contract + commercial UX
- [x] Contrato stock/secondary image/rich content y schemas derivados
- [x] ProductCard con descripción, hover y acciones rápidas desde Home/Catálogo
- [x] Consulta individual por WhatsApp y composición del detalle
- [x] Product Detail con rich content semántico
- [x] Carrito v2 consciente de stock y checkout condicionado
- [x] Imagen de producto en carrito con fallback compartido
- [x] Reconciliación de snapshots sin requests extra ni recortes silenciosos
- [x] Tests, responsive con fixtures locales, lint y build
- [x] Documentación y validaciones F9 (`docs/f9-validation.md`)

## F10A — Definitive Cajora contract: slugs / routing / tri-state availability
- [x] Schemas de slugs compartidos, saleMode, availabilityStatus y availabilityNote
- [x] Detail API y ruta /productos/:slug, cancelación y 404 neutral
- [x] Filtro categoria con slug y categorySlug hacia API; navegación conserva filtros
- [x] Disponibilidad triestado y nota de detalle como texto
- [x] Consulta WhatsApp propia por los tres estados
- [x] Adaptador temporal de carrito v2; ON_ORDER excluido y enlaces por ID retirados
- [x] Límites públicos de rich content
- [x] Suites específicas, lint/build y QA responsive con fixtures
- [x] Documentación y evidencia docs/f10a-validation.md

## F10B — Cart contract migration
- [x] Snapshot/persistencia v3 con slug y availabilityStatus
- [x] Retiro de booleano legacy y adaptador temporal
- [x] Enlaces públicos de carrito restaurados por slug
- [x] Reconcile v3 con quantity preservada y unicidad defensiva
- [x] Revalidación concurrente al entrar/cambiar conjunto
- [x] Loading, error parcial/total y retry
- [x] Stale stock / out_of_stock / on_order sin recortes ni eliminaciones
- [x] Gate WhatsApp tras verificación y coherencia
- [x] Tests, lint/build y QA responsive con fixtures
- [x] Documentación docs/f10b-validation.md


## F11 — Storefront visual / merchandising UX
- [x] Announcement bar y Header neutral con contador de unidades desde app
- [x] Hero con negocio/logo, CTA y banners informativos; contenido centralizado
- [x] Categorías por slug, Cómo comprar y FAQ nativa
- [x] ProductCard con enlace informativo único, badge y secundaria on-demand
- [x] Breadcrumbs, panel comercial y galería vertical desktop/horizontal mobile
- [x] Rich content, búsqueda, filtros, carrito y Footer coherentes
- [x] Revalidación y gate WhatsApp F10B conservados y comprobados
- [x] Suites, lint/build, QA responsive y teclado con fixtures locales
- [x] Documentación y evidencia en docs/f11-validation.md


## F12 — VITRUNO Brand Integration
- [x] Inspección de los seis assets reales y preservación de originales
- [x] Tokens y paleta VITRUNO con contraste revisado
- [x] Manrope headings e Inter body/UI, swap y fallback
- [x] BrandLogo mínimo; Header/Footer y Home con identidad local canónica
- [x] Catálogo/cards/detail/gallery/cart mediante tokens de marca
- [x] Favicon ICO, manifest con medidas reales y metadata básica
- [x] Responsive 320/375/768/1024/1440, teclado y zoom CSS 200%
- [x] Suites catálogo/carrito/WhatsApp, lint y build
- [x] DEC-010, documentación vigente e informe docs/f12-validation.md


## F13 — VITRUNO visual redesign / editorial storefront
- [x] Inspección de siete nuevos PNG y preservación de originales
- [x] Reemplazo de paleta anterior y tokens Tech contemporánea
- [x] Logo propuesta 3, Header/Footer oscuros y variante mobile
- [x] Hero editorial con producto existente/fallback, sin requests extra
- [x] Categorías/productos prioritarios y un único bloque editorial
- [x] Catálogo/cards/detail/galería y carrito refinados sin cambios de dominio
- [x] OG 1200×630, manifest 192/512 y retiro de referencia ICO anterior
- [x] Responsive 320/375/768/1024/1440, contraste, teclado y touch emulado
- [x] Pruebas catálogo/carrito/WhatsApp, lint y build
- [x] DEC-011 y documentación docs/f13-validation.md


## F14 — Production UI Polish
- [x] HomeHero con status explícito y skeleton neutral estable
- [x] Selección visual prioriza imagen; producto sin imagen conserva enlace/fallback
- [x] Logo horizontal corregido 1200×630 integrado sin modificar el PNG
- [x] Header mobile centrado y escala desktop ajustada
- [x] Footer mobile centrado, desktop izquierda/derecha preservado
- [x] QA responsive y flujo detalle → Inicio con geometría estable
- [x] Suites catálogo/carrito/WhatsApp, lint y build
- [x] Documentación docs/f14-validation.md y estado vigente


## F15 — Commercial Copy / Purchase Handoff
- [x] FAQ de envíos a todo el país
- [x] FAQ de tiempos según localidad/medio de envío
- [x] FAQ de transferencias bancarias/billeteras virtuales/efectivo
- [x] Cómo comprar con Finalizá por WhatsApp
- [x] CTA de carrito Finalizar compra por WhatsApp en estados habilitado/deshabilitado
- [x] Microcopy de entrega, medio de pago y datos necesarios
- [x] Suites, lint y build; aviso de bundle documentado
- [x] QA de FAQ y estados del carrito en 320/375/768/1024/1440
- [x] Documentación docs/f15-validation.md

## F16 — Navigation + Side Cart + Contact / Guidance Pages
- [x] Side Cart modal con store v3 existente, edición y apertura exclusiva por clic en Carrito
- [x] Header con cantidad en mobile y cantidad/total en desktop y menú compacto accesible
- [x] Contacto con Zod y mensaje WhatsApp independiente, sin persistencia de datos personales
- [x] Rutas lazy /contacto, /como-comprar y /preguntas-frecuentes
- [x] Pasos/FAQ reutilizados en Home y páginas; navegación Header/Footer ampliada
- [x] 42 pruebas, lint/build y regresiones comerciales
- [x] QA de ocho rutas en 320/375/768/1024/1440; teclado, foco y estados de stock
- [x] Arquitectura, diseño, DEC-012 y docs/f16-validation.md actualizados

### Corrección visual F16
- [x] Retirar carril derecho, banda inferior y botón flotante
- [x] Restaurar ancho completo y scroll natural del documento
- [x] Ocultar total del Header bajo lg; conservar totales dentro del carrito
- [x] Eliminar apertura automática tras agregar productos

### Polish del acceso y transición
- [x] Cápsula de carrito con bolsa/contador, Mi pedido y total desde lg
- [x] Deslizamiento del panel 250 ms y fade del overlay 200 ms
- [x] Reduced motion, contenido estable durante cierre y foco accesible

## F17 — Add-to-Cart Feedback + StorePanels Preload
- [x] Preload de StorePanels tras montar el Storefront, conservando code splitting
- [x] Fallback visible “Abriendo panel…” eliminado
- [x] “En carrito: N” retirado de superficies de producto
- [x] Estado efímero “✓ Agregado” durante 1200 ms, solo ante incremento real
- [x] Toast central accesible con Base UI, 1500 ms y un único provider
- [x] Reduced motion, sin foco/interacción capturados por toast
- [x] QA de Home/catálogo/detalle en seis anchos; límite y rechazo sin falso feedback
- [x] 42 pruebas existentes, lint y build correctos
- [x] QA del preload en build de producción con fixtures
- [x] Documentación y rendimiento en docs/f17-validation.md

### Corrección de primera apertura del panel
- [x] Reproducir demora y ausencia de transición en el build local
- [x] Inicializar Dialog.Root cerrado desde el primer render; retirar lazy/preload/hasOpened del panel
- [x] Medir primera/segunda apertura antes y después en producción local y desarrollo
- [x] Validar seis anchos, Escape/foco, carrito y reduced motion
- [x] 42 pruebas, lint/build; impacto del bundle y limitaciones documentados

### Notificación inferior con react-hot-toast
- [x] Instalar react-hot-toast 2.6.1 y actualizar lockfile, por solicitud explícita
- [x] Sustituir toast de Base UI por un único Toaster compartido
- [x] Tarjeta inferior con check, título y nombre del producto
- [x] Confirmación exclusiva ante incremento real; sin autoapertura del panel
- [x] Safe area, ancho responsive y reduced motion
- [x] 42 pruebas, lint y build; documentación de la migración
- [x] QA de 18 casos en seis anchos, producto actualizado en una sola tarjeta, rechazo/stock y accesibilidad

## F18 — Route Transition + Navigation Prefetch
- [x] Entrada del contenido de ruta: opacity + translateY 5 px, 180 ms ease-out
- [x] Reduced motion sin animación; shell/panel/toast fuera del wrapper
- [x] Loaders lazy reutilizados por router y prefetch
- [x] Prefetch por pointerenter/focus en Header, menú y Footer
- [x] Recuperación de import fallido sin rechazo sin manejar ni recarga global
- [x] QA Back/Forward y queries sin remontar contenido de catálogo
- [x] Seis anchos, teclado, skip link, foco y aria-current
- [x] 45 pruebas (tres nuevas), lint y build
- [x] QA del build local y regresión carrito/toast/revalidación/retry
- [x] Documentación y rendimiento en docs/f18-validation.md

## F19 — SEO Foundation + Google Indexing
- [x] robots.txt con rastreo general y sitemap canónico
- [x] sitemap.xml inicial de cinco rutas públicas, válido y sin dependencia remota
- [x] Canonicals https://vitruno.com.ar; catálogo sin queries
- [x] Metadata por ruta y dinámica por producto, sin duplicados
- [x] Open Graph/Twitter con host canónico e imagen real/fallback
- [x] Product/Offer JSON-LD con serialización segura y datos reales
- [x] Noindex carrito/404; estados de detalle sin metadata stale
- [x] QA SEO en 55 combinaciones y build local con fixtures
- [x] 54 pruebas, lint/build y documentación
- [ ] Tras deploy: verificar dominio real, Rich Results Test, enviar sitemap e inspeccionar URLs en Search Console (manual)
- [ ] Sitemap de productos: pendiente de una fuente/generación estable independiente de fallos remotos

## F20 — Meta Pixel + Consent + Event Tracking
- [x] Configuración pública opcional y loader idempotente
- [x] Preferencia versionada accepted/rejected y estado unknown seguro
- [x] Banner aceptar/rechazar y preferencias desde Footer
- [x] Revocación con bloqueo, persistencia y recarga; sincronización entre pestañas
- [x] PageView pathname-only y ViewContent por visita/ficha
- [x] AddToCart solo incremento real; InitiateCheckout solo clic habilitado
- [x] Contact de consulta individual/formulario válido sin campos personales
- [x] Sin Purchase/CAPI/Advanced Matching manual ni dependencia nueva
- [x] 59 pruebas, lint/build, QA local y cinco anchos
- [x] Documentación técnica y checklist de producción
- [ ] Meta Test Events y verificación de Automatic Advanced Matching OFF en producción (manual)
- [ ] Política pública de privacidad/cookies revisada por el responsable comercial/legal

## F21 — Final Storefront Polish
- [x] Skeleton compartido, cards/grid y ficha completa responsive
- [x] Home y catálogo con skeleton visual; búsqueda/categoría/página conservan shell y transición
- [x] Error/empty/404 diferenciados y retry local de datos
- [x] Hero Lattafa Oud For Glory, slug real confirmado y caché/fallback
- [x] Relacionados de misma categoría, sin actual/duplicados, ProductCard y scroll snap
- [x] FAQ compacta de tres preguntas contextuales y enlace global con prefetch
- [x] FAQ global y Cómo comprar con flujo por encargo
- [x] Anticipo 30%/saldo 70% en detalle, cálculo numérico testeado
- [x] CTA Consultar y encargar y WhatsApp de confirmación con URL pública
- [x] 64 pruebas, lint/build y QA en seis anchos
- [x] Smoke SEO/Meta y build local; documentación
- [ ] Revisión jurídica/comercial de cancelación, garantías y mecanismos legales reales
- [ ] Verificación en hosting/dispositivos reales y paneles externos de Meta/Search Console


## F21B — Encargos, FAQ agrupada y WhatsApp flotante
Refina la presentación de F21; sustituye el desglose de importes y las tres FAQ de encargo de esa fase.
- [x] Aviso compacto del 30% exclusivo on_order, conservando precio/badge/nota/CTA
- [x] Eliminar cálculo de importes sin consumidores y reemplazar prueba obsoleta
- [x] FAQ global con seis generales y un grupo de cuatro subacordeones tipados/accesibles
- [x] Una FAQ resumida en ficha por encargo y tres para disponible/agotado
- [x] WhatsApp global con mensaje exacto, número configurable y ausencia segura
- [x] Ocultar con paneles/cookies/toast y ceder a controles durante scroll
- [x] Sin Contact global mal clasificado ni cambios de mensajes/eventos existentes
- [x] 65 pruebas, lint/build y QA local de 36 combinaciones en seis anchos
- [x] Teclado/foco, reduced motion, configuración ausente y regresión SEO/Meta/checkout
- [x] Documentación y evidencia en docs/f21b-validation.md
- [ ] Revisión comercial/jurídica final y mecanismo real de arrepentimiento en fase específica
- [ ] Verificación tras deploy y en dispositivos/lectores físicos; paneles externos F19/F20

## Mantenimiento puntual — OG image cache bust
- [x] og-image.png → og-image-v2.png sin alterar bytes; referencias OG/Twitter/fallback y alt base actualizados
- [x] 65 pruebas, lint/build y asset 1200×630 íntegro en dist; sin referencias runtime antiguas
- [ ] Tras deploy: comprobar URL pública og-image-v2.png y re-scrape de Home con Meta Sharing Debugger

## F10.3 — VITRUNO Storefront Wholesale Pricing
- [x] Contrato público de catálogo pricing / priceSale / priceWholesale confirmado en Cajora local
- [x] Política global compartida, loading/error minorista y retry
- [x] ProductCard/ProductDetail con precios duales y mínimo desde Cajora
- [x] Cart v4 con migración explícita desde v3 y persistencia segura
- [x] Dominio puro, half-up por línea y tier RETAIL/WHOLESALE automático
- [x] Categorías combinables, faltante, ahorro y explicación de mayorista ausente
- [x] Header, Side Cart, filas y resumen con precios/totales efectivos
- [x] Revalidación de ambos precios, cantidades preservadas y gate existente
- [x] WhatsApp minorista/mayorista con importes efectivos y tipo explícito
- [x] Meta checkout efectivo; producto/SEO con minorista y sin eventos nuevos
- [x] 78 pruebas, lint y build; cero dependencias nuevas
- [x] QA responsive en seis anchos y smoke de build compilado
- [x] Documentación canónica y docs/f10-3-validation.md
- [ ] Smoke tras deploy con Cajora productivo, dispositivos reales y panel Meta

- [x] Ajuste visual F10.3: mayorista dominante, minorista secundario, cards con descripción de dos líneas; 18 casos visuales locales/6 anchos y 78 pruebas/lint/build OK

## F10.3 Visual Polish — Presentación
Implementado en dev por confirmación del usuario; qa es su referencia de revisión y la promoción se realiza manualmente.
- [x] Copy Solo minorista y contexto de ficha sin promoción contradictoria
- [x] Cards sin descripción, títulos acotados y precios/badges/acciones alineados
- [x] Progreso visual único desde wholesaleCandidate, con límites y semántica accesible
- [x] Resumen completo y Side Cart compacto; missing wholesale sin barra engañosa
- [x] Checkout minorista y dominio económico intactos
- [x] 88 pruebas, lint/build y 42 casos locales en seis anchos
- [x] Documentación/evidencia; recomendación operativa de precios de productos públicos
- [ ] Revisión/promoción manual dev → qa; producción y dispositivos físicos pendientes

### F10.3 Cart UX Clarity
- [x] Total actual antes del bloque de acceso mayorista en resumen y Side Cart
- [x] Progreso etiquetado, base de cálculo explicada y variante compacta
- [x] Mayorista desbloqueado con total/ahorro protagonistas y barra sin cociente
- [x] Missing/disabled sin progreso engañoso; checkout y cálculos intactos
- [x] Un aria-live por resumen, barra accesible y fixture 8950 / 6370 / 43630
- [x] 92 pruebas, lint/build, 48 casos locales en seis anchos y documentación

## Fix puntual — Catalog pagination scroll restoration
- [x] Inicio estable de resultados y scroll local solo al cambiar filters.page
- [x] Siguiente/Anterior y Back/Forward sin esperar success ni mover foco
- [x] Sin scroll adicional por montaje/retorno de ficha, filtros en misma página, retry o cantidades
- [x] F18, Links, filtros URL, redirect inválido, API y mayorista conservados
- [x] 98 pruebas, lint/build, 24 transiciones en seis anchos y regresiones locales
- [x] Evidencia en docs/qa-report.md; implementación en dev según acuerdo vigente

## Ajuste F10.3 — Wholesale information architecture / FAQ
- [x] Aviso exclusivo de catálogo, compacto, con mínimo dinámico y link a FAQ
- [x] Home y ficha sin aviso mayorista repetido ni párrafo redundante de Solo minorista
- [x] Grupo FAQ de seis preguntas con copy comercial sin monto fijo
- [x] Intro FAQ ampliada, encargos intactos y ficha contextual compacta
- [x] 103 pruebas, lint/build y 36 casos locales en seis anchos
- [x] Documentación; pricing, carrito, WhatsApp, SEO y Meta preservados

## Fix puntual — Agotado + FAQ mayorista por deep link
- [x] Availability copy: out_of_stock → Agotado en catálogo y carrito
- [x] CTA/gates de agotado y comportamiento Por encargo preservados
- [x] ID explícito opcional y Link de catálogo al hash mayorista
- [x] FAQ autoabre solo el padre válido, con scroll auto y sin foco añadido
- [x] FAQ normal/hash inválido, hijos cerrados y cierre manual nativo conservados
- [x] 109 pruebas, lint/build, 36 casos responsive y regresiones de historial/refresh
- [x] Documentación y evidencia; trabajo en dev para revisión manual en qa

## Visual polish — out_of_stock image badge
- [x] ProductCardImage muestra AGOTADO oscuro sobre imagen solo según availabilityStatus
- [x] ProductCard elimina el duplicado inferior y conserva alineación con espacio estructural
- [x] Disponible/Por encargo, ficha, carrito y CTA comerciales preservados
- [x] 112 pruebas, lint/build y QA local en 320/375/768/1024/1440/1920
- [x] Hover secundario, touch, foco/teclado y capturas inspeccionadas; evidencia en docs/qa-report.md
- [x] Implementado en dev según acuerdo vigente para promoción manual a qa

## Ajuste puntual — Buscador de productos y categorías
- [x] CatalogSearch: label visible Buscar productos o categorías y placeholder orientativo aprobado
- [x] Submit explícito, trim, máximo 150, limpieza y URL conservados; sin búsqueda/ranking local
- [x] 117 pruebas, lint y build correctos; cinco regresiones agregadas en suites existentes
- [x] QA con Cajora local: 11 términos, orden íntegro, search + categorySlug, limpieza, categoría, paginación y vacío
- [x] Responsive 320/375/768/1024/1440/1920, foco y capturas inspeccionadas; evidencia docs/qa-report.md

## UX comercial — compartir, última unidad y contacto
- [x] Compartir la ficha con URL canónica, cancelación silenciosa y copia con feedback.
- [x] Última unidad en cards y ficha cuando el estado es disponible y el stock es exactamente uno.
- [x] FAQ mayorista con consulta por WhatsApp y bloque de ayuda con Contacto.
- [x] Contacto responsive con atención online, redes oficiales y formulario existente.
- [x] 122 pruebas, lint, build y QA local en seis anchos. Evidencia en docs/qa-report.md.
- [ ] Comprobar el panel nativo de compartir en un dispositivo compatible.

- [x] Ajuste del aviso mayorista del catálogo con condiciones por categoría y CTA a WhatsApp. 122 pruebas, lint y build correctos.

## T4 — Stock público global de Cajora
- [x] Auditar contrato público, disponibilidad, última unidad, carrito, revalidación y cachés.
- [x] Actualizar la semántica de stockAvailable y cubrir regresiones con respuestas públicas.
- [x] Ejecutar 125 pruebas, lint, build y smoke local con fixtures en cinco anchos.
- [ ] Validar Cajora QA y VITRUNO QA con inventario de prueba autorizado. Comparar listado y detalle, verificar transferencia 5 → 3+2 y comprobar depósitos no predeterminados activos e inactivos.

## Rediseño comercial de Home
- [x] Hero multirrubro con CTAs, pasos de compra y servicios.
- [x] Categorías fotográficas con destinos de Cajora, próximo local y ficha compacta del producto existente.
- [x] 127 pruebas, lint, build, QA responsive y smoke con Cajora local.
- [ ] Revisar la Home desplegada en QA con los cinco WebP y las categorías de ese entorno antes de promover a producción.

- [x] Crédito discreto de desarrollo en el footer con enlace externo seguro. Lint y build correctos.

## Home orientada a productos y rendimiento móvil
- [x] Header móvil de una fila y hero compacto con los primeros productos antes de categorías.
- [x] Una consulta de 12 artículos e intercalación de categorías tras 2/4/6/8 según columnas, con orden DOM y tarjetas únicas.
- [x] Skeletons y producto dinámico con presentación deduplicada.
- [x] 130 pruebas, lint/build, QA en ocho anchos y comparación local de rendimiento fría/caliente.
- [ ] Revisión visual del propietario y smoke desplegado en QA antes de promover a producción.

## Acceso flotante al catálogo y entrada a fichas
- [x] Barra contextual Filtrar/Buscar en Inicio y Catálogo con categorías existentes y filtros URL combinables.
- [x] Diálogo Base UI con foco, Escape, limpieza y prioridad de cookies, toasts, menú y carrito.
- [x] Coordinación de colisiones en el observador existente de WhatsApp.
- [x] Entrada y cambio de ficha con scroll inicial y galería primero, con skeleton consistente.
- [x] 134 pruebas, lint/build y QA local en siete anchos. Comparación de solicitudes, CLS y bundle documentada.
- [ ] Smoke desplegado en QA y comprobación en Safari/Chrome móvil físico con teclado y safe areas.

## Barra estable y buscador cápsula — 2026-11-18
- [x] Reproducir ocultaciones por colisión: 15 de 48 posiciones; eliminar esa condición para la barra.
- [x] Umbral de primera fila real con un IntersectionObserver; continuidad hasta footer y espacio inferior.
- [x] Cápsula accesible con entrada/salida 200/150 ms, reduced motion y categoría temporal sin consultas.
- [x] 136 pruebas, lint/build y Edge local en 320/375/390/540/768/1024/1440; evidencia en docs/catalog-capsule-validation.md.
- [ ] Smoke desplegado en QA y pruebas físicas de teclado Android/iOS, Safari y notch/safe areas antes de promoción manual.

## Breadcrumbs, barra temprana y buscador glass — 2026-11-18
- [x] Breadcrumbs antes de galería y skeleton consistente, compactos sin overflow.
- [x] Activación al cruzar la segunda fila real por el 65% del viewport, con columnas reales y ausencia sin segunda fila.
- [x] Cápsula glass con contorno violeta permanente; filtros, foco y transiciones conservados.
- [x] 138 pruebas, lint/build; Edge local en siete anchos, solicitudes y CLS comparados. Evidencia en docs/catalog-glass-validation.md.
- [ ] Smoke desplegado en QA y teclado/notch/lector de pantalla en dispositivos físicos antes de promover manualmente.

## Ocho productos antes de categorías y dos columnas móviles — 2026-11-19
- [x] Inserción fija después de ocho artículos únicos; doce skeletons con igual distribución y sin suscripciones a breakpoints.
- [x] Home, ProductGrid y skeleton con dos columnas móviles, tres desde md y cuatro desde xl.
- [x] Cards compactas, precios íntegros, badges y CTAs táctiles; sin cambios comerciales ni consultas nuevas.
- [x] 140 pruebas, lint y build correctos.
- [x] QA local en nueve anchos, zoom 200%, estados extremos, filtros/paginación y comparación de rendimiento. Evidencia en docs/home-mobile-two-columns-validation.md.
- [ ] Smoke desplegado en QA y verificación física Android/iOS antes de promoción manual.

## Reset de scroll al aplicar categoría — 2026-11-19
- [x] Coordinar categoría y paginación en un único efecto local de CatalogPage.
- [x] Nuevas entradas/cambios de categoría por PUSH comienzan en scrollY=0; POP conserva restauración nativa.
- [x] 144 pruebas, lint/build y Edge local en 320/375/390/768/1440, carga lenta e historial. Evidencia en docs/category-filter-scroll-validation.md.
- [ ] Smoke desplegado y comprobación física de navegación touch/teclado móvil antes de promoción manual.

## Zoom-in y purple glow — 2026-11-19
- [x] Barra con entrada escala/opacidad de 200 ms, sin reactivarse durante scroll continuo.
- [x] Buscador con zoom de 220 ms, halo violeta estático y salida completa de 150 ms también al enviar.
- [x] Reduced motion sin movimiento; cierre/foco/prioridades conservados.
- [x] 146 pruebas, lint/build y Edge en seis anchos; solicitudes, CLS y bundle comparados en docs/purple-glow-validation.md.
- [ ] Smoke en QA y teclado/safe areas en dispositivos físicos antes de promoción manual.

## Google Maps en footer y retiro de próxima apertura — 2026-11-25
- [x] Mapa exacto de Vitruno al principio del footer, lazy y con altura responsive reservada.
- [x] Preservar navegación, cookies, crédito Abrahamdev y espaciador de StoreLayout.
- [x] Retirar banner/componente/configuración sin uso; conservar el WebP histórico.
- [x] Lint/build y 26 pruebas del archivo afectado correctos. Suite completa: 146/147; falla previa en mensaje WhatsApp con emoji esperado, ajena al cambio.
- [x] QA local de cuatro rutas en seis anchos, orden 8+categorías+4, ausencia de descarga del banner y tres solicitudes API iniciales de Home.
- [ ] Smoke desplegado en QA y navegación touch/teclado físico del mapa. Evidencia en docs/footer-maps-validation.md.

## UX Contacto: local físico y enlaces de acción — 2026-11-25
- [x] Verificar CID de Vitruno con dirección 1504 en Google Maps real.
- [x] Dirección/horarios oficiales y filas enlazadas completas para ubicación y WhatsApp; redes existentes.
- [x] Conservar formulario, tracking sin duplicación, configuración WhatsApp y único mapa lazy del footer.
- [x] Lint/build y 27 pruebas relacionadas correctos. Suite completa 147/148 por discrepancia previa del emoji WhatsApp.
- [x] Edge en seis anchos, zoom 200%, click en icono/texto, teclado y validación/handoff del formulario. Evidencia en docs/contact-local-validation.md.
- [ ] Smoke desplegado en QA y aplicaciones Android/iOS reales antes de promoción manual.

## F1 — Política mayorista AMOUNT/QUANTITY y unitType — 2026-11-29
- [x] Contrato público con tipo activo, mínimos nullable y cinco unidades canónicas; datos inválidos cierran wholesale sin romper retail.
- [x] Cálculo por importe mayorista o cantidad UNIT, sin combinar criterios ni precios por línea.
- [x] Cart v5: migración v3/v4, unidad pendiente en hidratación, reconciliación y protección de checkout frente a snapshots viejos.
- [x] Progreso/ARIA/copy/FAQ dinámicos y reconocimiento de clientes mayoristas por WhatsApp.
- [x] 104 pruebas relacionadas pasan; suite completa 161/162 (única falla previa de emoji WhatsApp). Lint/build correctos.
- [x] HTTP local real: negocio, listado y detalle 200, policy QUANTITY/3 y unitType coincidente. Smoke fixtures 320/375/390/1440, checkout y dos pestañas sin bucle.
- [ ] Gate de API QA remota: falta dominio completo. La ruta /api/public/catalog fue confirmada, no identifica el host QA.
- [ ] Smoke desplegado y dispositivos físicos antes de promoción manual. Evidencia docs/wholesale-amount-quantity-catalog-validation.md.

## F2 — Cierre de integración local y suite WhatsApp — 2026-11-29
- [x] Corregir únicamente la expectativa heredada del saludo general sin emoji; mensaje comercial y aserciones de seguridad conservados.
- [x] WhatsApp 10/10, suite completa 162/162 y suites mayoristas/carrito relacionadas 104/104; lint, build y diff check aprobados.
- [x] Contrato Cajora local real: HTTP 200 y parsing de negocio/listado/detalle; QUANTITY dinámico de 3 UNIT. Frontend existente localhost:5173 con API localhost:3000/api/public.
- [x] Smoke real y fixtures en 320/375/390/768/1440; progreso/ARIA, WhatsApp preparado, carrito v3/v4/v5, revalidación, stock, encargo, retry y dos pestañas sin bucles.
- [x] Registrar aclaración del propietario: no hay QA desplegado. La falta de host mencionada en F1 era una limitación histórica, no una URL aún por solicitar.
- [ ] Promoción manual dev → qa de F2; validación desplegada y dispositivos físicos pendientes antes de recomendar qa → master según los gates originales.
- [x] GO técnico local / NO-GO de liberación a master; informe docs/wholesale-f2-qa-release-validation.md. Sin cambios al motor F1 ni operaciones Git de escritura.

## F3 — Auditoría final y liberación condicionada — 2026-11-29
- [x] Confirmar PR #87/F1 y #88/F2 fusionados en qa; dev 882439a y qa 065e966 tienen árbol idéntico. Master 9d9b83f y merge base comparten árbol: diferencia funcional F1/F2 de 38 archivos, sin inferir conflictos por diverged.
- [x] Repetir suite completa 162/162, lint y build sin errores/warnings; smoke real local y fixtures en 320/375/390/768/1440, parsing de API HTTP 200 y paridad unidad/precios/stock.
- [x] Auditar política única, UNIT, precio mayorista de todas las líneas, v5/reconciliación, snapshots obsoletos, checkout, storage y WhatsApp sin cambios al motor.
- [x] Registrar aceptación expresa del propietario de ausencia de staging y dispositivos físicos pendientes. GO para preparar PR manual condicionado; API productiva no identificada ni consultada.
- [x] Preparar docs/wholesale-f3-release-gate-validation.md y docs/wholesale-f3-qa-to-master-pr.md; identificar Railway, plan postdeploy y límites de rollback v5→v4.
- [ ] Propietario: promover documentación dev → qa, revisar diff/conflictos del PR real y confirmar revisión recuperable en Railway antes de publicar. Sin rollback disponible, mantener NO-GO operativo.
- [ ] Propietario: promoción qa → master/despliegue manual y smoke inmediato con API configurada y Android/Chrome/iOS/Safari. Codex no publicó ni envió mensajes.

## F3-A — Combos, promociones y descubrimiento — 2026-12-07
- [x] Contrastar contrato público de Cajora y GET locales reales con schemas; negocio/productos/combos y detalles HTTP 200 con no-store.
- [x] Incorporar promociones por tier con fail-closed, precio maestro separado, tachado únicamente de oferta vigente del mismo tier y consulta comercial sin agregar al carrito con otro importe.
- [x] Implementar /combos y /combos/:slug, búsqueda/paginación URL, errores/retry/404, composición, condiciones, ahorro backend, capacidad estimada y agotados visibles.
- [x] Añadir sección independiente Home limitada a cuatro combos, navegación compartida, rutas lazy, canonical/OG y sitemap; conservar orden 8+categorías+4 y productos sin oferta.
- [x] Reloj compartido asOf+monotónico, countdown accesible, retiro al vencer, revalidación con dedupe/cancelación, foco/visibilidad y cleanup; eliminar reutilización de snapshots comerciales de merchandising.
- [x] Conservar dominio/persistencia v5, AMOUNT/QUANTITY, encargos 30/70 y medición; solo aviso de transición en CartPage. Sin nuevas dependencias ni datos/hosting/backend modificados.
- [x] 11 pruebas nuevas focalizadas y suite 173/173; lint/build correctos. Smoke fixtures 320/375/390/768/1440 y API/UI real local 375/1440; expiración producto/combo con 503 y retry comprobada.
- [ ] Verificar Cloudflare/headers y fallback SPA productivos, Android/iOS/Safari físicos y red móvil al promover manualmente; no acreditados por pruebas locales.
- [x] F3-B: carrito PRODUCT/BUNDLE, migración, promociones, Decimal.js y WhatsApp unificado completados en la sección F3-B; se mantiene fuera del alcance histórico F3-A.
- [x] Evidencias, PASS/PENDIENTE y límites en docs/vitruno-f3a-combos-promociones-validation.md. Sin commits, PR ni promoción automática.


## F3-B — Carrito mixto, precios efectivos y WhatsApp unificado — 2026-12-07
- [x] Cart v6 PRODUCT/BUNDLE con namespace kind:ID, migración v3/v4/v5, recuperación parcial de referencias y confianza comercial solo en memoria.
- [x] Motor Decimal precision60/ROUND_HALF_UP; demanda física agregada, AMOUNT por maestros wholesale y QUANTITY solo UNIT, sin doble descuento/cobro de componentes.
- [x] AUTO_WHOLESALE provisional, null sin cero inventado y bloqueo de propuestas parciales, disponibilidad insuficiente o datos no verificables.
- [x] Revalidación global y antes de WhatsApp con GET públicos, componentes distintos seleccionados, pool acotado/dedupe, cancelación y rechazo de respuestas obsoletas.
- [x] Vigencia/foco/visibilidad, cambios con revisión explícita, dos pestañas sin eco, cantidades sin requests por pulsación y header/SideCart/CartPage consistentes.
- [x] Agregar productos ofertados y combos utilizables; retirar transición F3-A. WhatsApp unificado con popup/fallback seguro, composición informativa y condición estimada.
- [x] Consentimiento/Pixel preservados: AddToCart real, Contact y namespace bundle, InitiateCheckout solo al abrir consulta verificada, sin Purchase.
- [x] 193/193 pruebas completas, 39/39 focalizadas, lint/build y diff check correctos. Smoke cinco anchos/dos pestañas con fixtures; API/UI local real375/1440, candidato83500 y total82755.
- [x] Documentar decisiones, rollback v5/v6 y evidencia en docs/vitruno-f3b-carrito-mixto-validation.md; sin PR remoto ni Git de escritura.
- [ ] Propietario: revisar/promover manualmente dev → qa, smoke en configuración autorizada, dispositivos físicos y hosting/Cloudflare antes de master.
- [ ] Triar/mitigar los 27 hallazgos npm existentes, incluido critical cross-spawn; ninguno corresponde a la nueva decimal.js. Sin audit fix en esta fase.


## Corrección integral de UX comercial posterior a F3-B — 2026-12-07
- [x] Cards de combos compactas, CTA interno, conteo de artículos, dos columnas móviles y condición única; componentes completos solo en detalle/carrito.
- [x] Badge real por tier y countdown destacado compartido; sin descuentos inventados ni urgencia falsa. Navegación Combos global según existencia pública compartida.
- [x] WhatsApp breve sin composición/jerga; pago opcional y entrega obligatoria sin defaults, costo ficticio ni persistencia de preferencias.
- [x] Verificar antes de habilitar; enlace directo sin about:blank ni GET en click, guarda síncrona, ventana efímera de 60s y cantidades agrupadas en 300ms.
- [x] Foco/visibilidad coalescidos y refresco sin desmontar grilla, error/retry y 404; conservar stock, revisiones y sincronización entre pestañas.
- [x] 202/202 tests, lint/build/diff check; Edge en seis anchos y Cajora local real. Informe único docs/vitruno-ajustes-ux-comercial-post-f3b-validation.md.
- [ ] Revisión/promoción manual dev → qa; WhatsApp nativo, Android/iOS/Safari físicos y hosting antes de master. Sin Git de escritura, PR ni deploy realizados.

- [x] Refinamiento visual de oferta limitada según referencia del propietario: bloque horizontal compacto con dígitos blancos sobre violeta, separadores y descuento sólido junto al precio y en galería; 202 tests/lint/build y seis anchos con Cajora local real, sin cambios comerciales.


## Checkout entrega/pago y acción Comprar — 2026-12-07
- [x] Una pantalla: selección editable, entrega/pago en radio-cards y Tu pedido; dos columnas desktop, resumen final en móvil y sin wizard/datos personales.
- [x] Ubicación centralizada/enlace Maps seguro al retirar; envío a coordinar sin costo inventado; pago opcional limpiable y entrega obligatoria sin defaults.
- [x] Resumen primeras tres líneas + desplegable, miniaturas/fallback, unidades comerciales y total completo desde pricing; alertas/revisión y WhatsApp directo conservados.
- [x] Comprar PRODUCT/BUNDLE con demostración única desktop por pestaña y éxito real; móvil/tablet y compras siguientes solo toast. Sesiones persistidas y vaciar/reagregar no habilitan otra demostración.
- [x] 211/211 tests, 57/57 focalizados, lint/build/diff check PASS; build con aviso >500kB. Edge en 18 combinaciones (1/3/20 líneas y seis anchos), foco/Escape/Maps, Pixel simulado y Cajora local real.
- [x] Informe único docs/vitruno-checkout-entrega-pago-comprar-validation.md y texto de PR dev → qa; sin Git de escritura, backend, env ni dependencias modificados.
- [ ] Revisión/promoción manual dev → qa, dispositivos físicos y hosting/Cloudflare antes de master; límites transaccionales de API pública conservados.


## Corrección integral de checkout, indicaciones y resumen desplazable — 2026-12-07
- [x] Eliminar Tu selección y edición directa de /carrito; un CTA exacto a izquierda, resumen único a derecha y orden móvil entrega/pago/nota/resumen/CTA.
- [x] Lista completa de solo lectura con scroll propio, barra visualmente oculta, pista/tabIndex según overflow, totales fuera y sticky solo cuando cabe.
- [x] Editar carrito abre sidebar existente con trigger real; sincronización de cantidades, eliminación, total/tier, revisión y vacío sin perder guardas.
- [x] Indicaciones opcionales locales max300, saneado/trim/saltos/emoji y WhatsApp sin doble encoding; typing/opciones sin GET, reset al vaciar.
- [x] 218/218 tests, lint/build/diff check PASS; 24 casos responsive, scroll teclado/rueda/touch simulado/zoom CSS200%, dos pestañas, stock/precio/vencimiento y API/UI real local. Aviso >500kB conservado.
- [x] Informe único docs/vitruno-checkout-visual-fiel-usaimport-validation.md y texto de PR manual dev → qa. Video no accesible: aplicada especificación textual completa.
- [ ] Revisión/promoción manual qa, dispositivos físicos, zoom nativo y hosting antes de master. Sin Git de escritura, dependencias, backend ni despliegue.
