# VITRUNO — Checkout entrega/pago y acción Comprar

Fecha: 2026-12-07, Argentina. Una sola entrega en dev, preparada para promoción manual dev → qa → master.

## Base y límites

Rama dev y árbol inicialmente limpio. HEAD `b1d4a24bb509ed49474b2c592ff7d5ce5acbb6ad`, árbol `f70f7e343676a2f8c69fe816f1eb01b719d69e45`, coincidentes con la base dev aportada. No se presupone que master contenga estos cambios ni se modificaron ramas/remotos/historial.

Se leyó el prompt del propietario y se usó su captura únicamente como referencia de distribución, jerarquía y controles. Identidad VITRUNO conservada: tarjetas blancas, texto oscuro, acento violeta y selección lavanda. Sin wizard, rutas nuevas, datos personales, cobros ni notificador paralelo.

Sin dependencias, cambios a package/lock, env files, Cajora/API/DB, política, pricing, persistencia, promociones, hosting/Cloudflare, Git de escritura, PR remoto ni mensajes enviados.

## Archivos y responsabilidades

| Archivos | Cambio |
| --- | --- |
| `pages/cart/CartPage.tsx` | Una sola pantalla: selección editable → entrega → pago en izquierda; resumen final a la derecha desde lg y al final en móvil. Mantiene useStorefrontPricing, readiness, guardas de preferencias, revisión, retry y analytics. Resumen sticky desktop con alto acotado/scroll accesible cuando excede viewport; móvil sin sticky. |
| Nuevo `pages/cart/CheckoutPreferencesFields.tsx` | Radio-cards accesibles con legend/label, entrega obligatoria y pago opcional sin defaults, con limpieza. Retiro usa address/city/mapsHref centralizados; toda la fila Maps abre en nueva pestaña segura. Envío a coordinar, sin formulario personal, costo ficticio ni iframe adicional. Iconos decorativos SVG livianos, sin añadir familias de pesos al bundle inicial. |
| `features/cart/components/CartSummary.tsx` | Tu pedido con miniaturas/fallback, nombres accesibles, cantidad y subtotal de línea; primeras tres líneas y details para el resto. Cuenta unidades comerciales, sin expandir componentes. Subtotal/total efectivo provienen únicamente de pricing; null sigue pendiente. Envío/retirada descriptivos, progreso y advertencias/revisión/CTA siempre fuera del contenido colapsado. |
| `features/cart/components/CartItemRow.tsx` | Fila compacta con enlaces, miniatura/fallback, controles de 44px, subtotales, stock/encargos y composición desplegable; conserva acciones y advertencias existentes. Jerarquía h3 dentro de Tu selección/panel. |
| `features/cart/components/AddToCartButton.tsx` | Comprar para PRODUCT/BUNDLE agregables. Compara cantidad real antes/después, conserva ✓ Agregado y rechazo por stock/datos. Expone callback de feedback UI tras éxito; conserva onAdded para Pixel, sin importar App desde Cart. Omite toast solo cuando se abrió la demostración. |
| Nuevo `app/compositions/cart-add-feedback.ts` | Decisión única de introducción por pestaña: sessionStorage UI con fallback en memoria, media query desktop y trigger real conectado. Ningún efecto abre panel observando items.length. |
| `app/StoreRoute.tsx` | Inicializa únicamente la elegibilidad de la guía al montar el shell: si arranca con selección persistida, consume la guía aunque se vacíe antes del primer clic. No abre UI desde hidratación ni cambia el coordinador comercial. |
| `app/compositions/ProductCommerceActions.tsx`, `BundleCommerceActions.tsx` | Ambos inyectan el mismo callback de UI; Home, catálogo y fichas comparten el comportamiento. AddToCart sigue condicionado al éxito real y al consentimiento existente. |
| `features/cart/components/CartPreview.tsx`, `app/compositions/StorePanels.tsx` | Seguir comprando cierra el panel; Continuar compra navega a /carrito. Reutiliza cierre, Escape, backdrop, scroll y retorno de foco de SidePanel; sin modificar ese primitive. |
| `features/whatsapp/components/WhatsAppCheckoutLink.tsx` | Texto Finalizar por WhatsApp y presentación integrada al resumen. Misma guarda síncrona y anchor nativo, sin about:blank, GET al click ni cambio del builder. |
| `tests/checkout-purchase.test.cjs`, `wholesale-visual.test.cjs` | Nueve casos nuevos y adaptación de expectativas de presentación del resumen, conservando sus cálculos, ARIA y casos anteriores. |

No cambian `prepare-cart-whatsapp`, motor Decimal, AMOUNT físico maestro, QUANTITY UNIT, fecha exclusiva, promoción/tier, stock, encargos/anticipo, esquemas/migraciones v6, JSON persistido, mensaje WhatsApp ni payloads analytics.

## Regla de la primera demostración

- Escritorio = min-width 1024px AND hover:hover AND pointer:fine; tablet táctil horizontal no califica.
- Solo un clic exitoso con carrito previamente vacío puede abrir. Callback síncrono tras comprobar incremento real, pasando el botón activador a openCart.
- Primer éxito consume la elegibilidad de la sesión incluso si ocurre en touch o con carrito ya lleno. Vaciar/reagregar y reload no repiten la demostración.
- Sesión que arranca con carrito persistido queda inhabilitada desde el montaje del shell; limpiar ese carrito antes del primer Comprar no la habilita.
- Marcador `vitruno-cart-introduction-v1` exclusivamente en sessionStorage, sin storage listener ni datos comerciales. Fallback seguro en memoria si está bloqueado. Otra pestaña independiente tiene su propio marcador; la selección comercial sí conserva su sincronización normal.
- No se abre por rehidratación, revalidación, cambio de política, navegación u otra pestaña. Si el menú está abierto o el trigger desconectado, no se reemplaza su foco.
- Primer panel sustituye el toast; demás éxitos usan el toast existente. Rechazos no marcan éxito, no emiten AddToCart y no abren panel.
- Se conserva el retorno de foco existente: vuelve al activador si está conectado/habilitado; durante los 1200ms de ✓ Agregado deshabilitado, SidePanel tiene su fallback seguro al acceso del header. No se eliminó el bloqueo temporal para conseguir foco artificial.

## Validación ejecutada

| Gate | Resultado real |
| --- | --- |
| `node --test tests/*.test.cjs` | PASS: 211/211, cero fallos/cancelados/skipped. Base202 + nueve pruebas nuevas. |
| Suites focalizadas checkout-purchase/cart-commercial/commercial-ux/whatsapp/analytics/cart-revalidation-lifecycle | PASS: 57/57. |
| `npm run lint` | PASS, exit0. |
| `npm run build` | PASS, TS/Vite exit0. Aviso de tamaño: paquete principal aproximadamente502,4kB bruto/157,5kB gzip, ligeramente mayor al umbral500kB. No se ocultó el aviso ni se cambió el threshold. Build final normal, sin Pixel de fixture. |
| `git diff --check` | PASS. |
| Edge aislado, build servido localmente | PASS: 18 combinaciones de 1/3/20 líneas × 320/375/390/768/1024/1440, con producto+combo y nombre largo, sin overflow. Orden selección/entrega/pago/resumen en móvil y dos columnas desktop comprobados. |
| Resumen y entrega/pago | Tres líneas iniciales, 17 restantes desplegables con veinte líneas, total completo; opciones sin GET, sin costo ficticio, pago borrable, ubicación centralizada. Link Maps de prueba navega a su destino en pestaña nueva interceptada. |
| Comprar y panel | Primer PRODUCT por teclado abre, sin toast duplicado; segundo éxito emite toast sin panel. BUNDLE usa misma regla; móvil375/tablet1024 táctil solo toast. Manual header, Escape, Seguir comprando y retorno de foco comprobados; reload, vaciar/reagregar, sesión persistida limpiada antes de comprar y otra pestaña no producen aperturas indebidas. |
| Seguridad comercial | WhatsApp nativo directo interceptado: cero GET al click, cero window.open programático, un InitiateCheckout. Stock/precio cambiado bloquea y exige revisión; compra al máximo sin toast/evento/panel. No Purchase. Guías y fallback de storage también tienen pruebas unitarias. |
| Cajora local real | GET públicos HTTP200/no-store. Combo Belleza + Aceite Karseell Premium: 6 físicos, criterio QUANTITY mínimo3 dinámico, candidato83500 y total efectivo WHOLESALE82755. UI real375/1440 con miniaturas y primera demo; URL preparada/inspeccionada sin abrir ni enviar WhatsApp. |

Pixel/consentimiento del smoke están simulados con SDK interceptado y ID ficticio solo en el entorno de un build temporal. No se alteró .env ni se enviaron eventos a Meta. Navegación WhatsApp y Maps del fixture se interceptó antes de salir a sus servidores; la comprobación local real no abrió WhatsApp. No se consultaron endpoints privados ni se mutaron campañas, stock o ventas.

El script integral recorre muchas rutas/estados y selecciona hasta veinte fuentes; sus GET acumulados son de ese recorrido, no polling nuevo. La apertura del panel no agrega una revalidación propia. Servidores del propietario conservados; servidor estático temporal del build se cerró al terminar. Sin promesa de stock reservado ni cotización transaccional de backend público.

## Evidencias

Directorio: `C:/Users/Abrah/.codex/visualizations/2026/10/01/01a0f4d0-0ee0-7c52-8453-0a514659d862/`.

- `checkout-tests.log`, `checkout-focused.log`: resultados de suites.
- `checkout-smoke.cjs/json`: matriz responsive/feedback/checkout con fixtures y 0 errores JS registrados.
- `checkout-pickup-{375,1440}.png`, `checkout-shipping-{375,1440}.png`: retiro y envío, capturas inspeccionadas.
- `checkout-first-sidebar-1440.png`: primera demostración desktop, captura tras la transición existente.
- `checkout-real-local.cjs/json`, `checkout-real-cart-{375,1440}.png`, `checkout-real-first-sidebar-1440.png`: API/UI reales locales, capturas inspeccionadas. En desktop se captura desde scroll inicial para representar la alineación real, no la posición sticky después de elegir controles más abajo.

## QA pendiente del propietario

- [ ] Crear/revisar/promover manualmente el único PR dev → qa.
- [ ] Verificar opciones, Maps y regreso de WhatsApp en Android/iOS/Safari físicos, con teclado/safe areas/bloqueadores reales; sin enviar una consulta de prueba.
- [ ] Antes de master, revisar hosting/fallback SPA/Cloudflare, deuda de dependencias previamente documentada y smoke del entorno publicado. No se declara producción validada.

No hay bloqueo funcional local identificado ni aprobación automática de producción. El aviso de tamaño de build se registra como observación de rendimiento; no cambia la corrección económica del pedido. No se creó PR, commit, push, merge ni despliegue.

## PR conceptual único dev → qa

Título: `feat(storefront): rediseñar checkout y optimizar acción Comprar`

El carrito concentra la selección editable, entrega y pago en la izquierda y un resumen Tu pedido con las primeras tres líneas, total completo y WhatsApp directo a la derecha; móvil conserva ese orden en una columna. Radio-cards accesibles reutilizan la ubicación del local, pago opcional y entrega obligatoria, sin datos personales ni cobros online.

Comprar añade productos/combos con el feedback existente. Una sola demostración del lateral por pestaña, solo en escritorio con carrito que empieza vacío, explica cómo acumular compras; compras posteriores y dispositivos táctiles usan toast. Sesiones persistidas, rehidratación y otras pestañas no abren UI accidentalmente. Pricing, verificación de60s, revisión de cambios, persistencia v6 y mensaje WhatsApp permanecen intactos.

Validación: 211 tests completos, 57 focalizados, lint/build/diff check, 18 combinaciones responsive y Cajora local real. Build exitoso con aviso de paquete principal >500kB. Checklist: primer/segundo Comprar, Maps/retiro/envío, resumen3+, WhatsApp nativo y revisión mobile/hosting antes de master. Promoción y publicación manuales del propietario.
