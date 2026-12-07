# VITRUNO — Corrección de checkout, indicaciones y resumen desplazable

Fecha: 2026-12-07, Argentina. Una entrega local en dev; promoción manual dev → qa → master.

## Base y alcance

Rama dev, árbol inicialmente limpio, HEAD `6cd3a82827fbd2c45e2886762d92305a9e205461`, coincidente con la base dev aportada. No se asumió estado de master ni se hicieron operaciones Git de escritura. Se leyeron AGENTS, tareas, criterios vigentes y los módulos afectados. El video citado no llegó como adjunto accesible ni apareció en `C:/Users/Abrah/Downloads/2026-12-07 04-08-53.mp4`; no se afirma haberlo visto. Se aplicó la especificación textual completa del propietario, que expresamente permite ese fallback.

Sin dependencias, cambios a package/lock, env files, backend, API pública, pricing, política, stock, persistencia v6, Comprar, panel global, Meta Pixel, SEO o Home. No se enviaron mensajes ni se publicó/desplegó.

## Diseño y archivos

- `pages/cart/CartPage.tsx`: elimina Tu selección y toda edición directa. Grid único: entrega/pago → indicaciones → CTA/estados a izquierda; Tu pedido a derecha. En móvil, DOM y CSS mantienen entrega → pago → indicaciones → resumen → CTA, sin duplicar resumen ni finalización. Editar carrito inyecta openCart con el botón real; errores, retry y revisión permanecen próximos al CTA izquierdo.
- `pages/cart/CheckoutPreferencesFields.tsx`: conserva radio-cards y estado controlado. Sin default; pago opcional limpiable, entrega obligatoria. Retiro reutiliza dirección/city/mapsHref y etiqueta Ver en Google Maps; envío a coordinar. Se evita repetir el aviso de entrega faltante en controles y CTA.
- `features/cart/components/CartSummary.tsx`: una única lista completa, sin slice/details ni controles de cantidad/borrado ni links que desmonten las preferencias locales. Miniaturas/fallback, nombres completos accesibles con clamp visual, cantidades y subtotales; unidades comerciales sin expandir combos. Totales del mismo pricing, bajo label Total de mercadería; envío separado y sin monto ficticio. Editar carrito abre el lateral existente.
- Scroll limitado al área de ítems: max-height min(18rem,40dvh), overflow-y auto y scrollbar visualmente oculta en estándar/WebKit. ResizeObserver detecta overflow, añade pista y tabIndex=0 solo cuando hace falta, observa cambios de contenido/tamaño y limpia listeners/observer/RAF. Encabezado, totales/progreso y edición quedan fuera del scroll. El panel completo nunca usa overflow-y; sticky desktop solo si su altura cabe en viewport menos48px, si no permanece en el flujo. Móvil no es sticky.
- `features/whatsapp/types/whatsapp.types.ts`: notes opcional en preferencias UI locales. Nuevo `domain/checkout-notes.ts`: normaliza CRLF/tabs/controles, trim por línea, descarta vacías, limita300 unidades UTF-16 sin partir emoji ni dejar surrogates inválidos. `domain/whatsapp-message.ts`: agrega Indicaciones solo con contenido, antes de la pregunta final. Cantidades, unitarios/subtotales, total y encoding anteriores intactos.
- `features/whatsapp/components/WhatsAppCheckoutLink.tsx`: texto exacto Finalizar compra por WhatsApp; mismas guardas y enlace nativo. `prepare-cart-whatsapp` y `whatsapp-checkout` ya transportaban preferencias tipadas y transmiten notes sin nueva API ni cambio de confianza. La guarda de CartPage sobre la identidad de preferencias revoca el handler capturado al cambiar nota, pago o entrega; nueva nota genera nuevo href sin GET.
- Tests: nuevo `checkout-notes-layout.test.cjs` con siete casos; ajustes puntuales de presentación en `checkout-purchase.test.cjs`/`wholesale-visual.test.cjs`, sin quitar regresiones económicas.

Preferencias/nota no se persisten y se resetean al vaciar desde el sidebar (cambio de key del contenido vacío). No se limpia la selección ni la nota al abrir WhatsApp. Se conservan AMOUNT físico maestro, QUANTITY UNIT, Decimal, condiciones/tier, stock, ofertas/fechas, carritos v3-v5→v6, anticipo y comportamiento Comprar previo.

## Gates ejecutados

| Gate | Resultado real |
| --- | --- |
| `node --test tests/*.test.cjs` | PASS 218/218; cero fallos/cancelados/skipped (base211 + siete nuevas). |
| `npm run lint` | PASS, exit0. |
| `npm run build` | PASS, TS/Vite exit0; aviso existente de paquete principal >500kB (~504kB bruto/158,2kB gzip). No se ocultó el umbral. Último build normal, sin ID Pixel de fixture. |
| `git diff --check` | PASS. |
| Navegador fixtures | PASS24 combinaciones: 1/3/6/20 líneas × 320/375/390/768/1024/1440. Una lista completa y un CTA, sin Tu selección ni controles de edición directa, sin overflow horizontal. |
| Scroll/accesibilidad | Rueda y PageDown cambian scrollTop de ítems sin mover totales ni scroll de página. Scroll táctil mediante Input.dispatchTouchEvent/CDP en móvil375, reduced-motion y zoom CSS200% sin overflow; no equivale a móvil físico ni zoom nativo de cada navegador. |
| Edición | Editar → sidebar; incrementar/disminuir/eliminar sincroniza líneas, contador, total/tier y estado de verificación; cantidades agrupadas, sin GET por pulsación. Escape retorna foco a Editar. Vaciado muestra estado vacío y elimina nota/preferencias/total viejo; Comprar posterior conserva regla anterior sin autoapertura extra. |
| Nota/preferencias | Texto vacío omitido,1–300/saltos/controles/emoji y encoding probados. Tipear/cambiar pago/entrega no hace GET y actualiza href. Sin componentes de combo ni jerga interna. Dos pestañas mantienen actualización comercial sin perder la nota local. |
| Guardas | Error503, retry, cambio de precio/stock, reconocimiento obligatorio, promoción vencida y TTL60s comprobados; acciones pendientes visibles a izquierda. WhatsApp nativo interceptado sin GET ni window.open programático, InitiateCheckout único con consentimiento simulado, sin Purchase. |
| API/UI real local | GET públicos HTTP200/no-store; Combo Belleza + Aceite Karseell Premium: 6 físicos, candidato83500, total efectivo WHOLESALE82755. UI375/1440 con nota en URL preparada, sin abrir/enviar WhatsApp, sin errores JS registrados. |

Browser fixtures: cero pageerrors,300 GET acumulados de todo el recorrido y una navegación wa.me interceptada. No son polling nuevo. Pixel se probó con SDK interceptado e ID ficticio solo en el entorno temporal del build, sin editar .env; luego build normal. Servidor estático temporal cerrado al terminar y servidores del propietario conservados. En los primeros intentos se corrigió el timing del script entre Home/PageDown y rueda, y el selector del estado vacío (presente legítimamente tanto en main como en sidebar); la ejecución final pasó sin cambios funcionales adicionales.

## Evidencias locales

Directorio `C:/Users/Abrah/.codex/visualizations/2026/10/01/01a0f4d0-0ee0-7c52-8453-0a514659d862/`:

- `checkout-correction-tests.log`; `checkout-correction-smoke.cjs/json` (24 casos y controles adicionales).
- `checkout-correction-{1,6,20}-{375,1440}.png`: capturas de diseño y lista completa; desktop1/6 y móvil20 inspeccionados.
- `checkout-correction-edit-sidebar.png`: interacción de edición del pedido.
- `checkout-correction-real-local.cjs/json`, `checkout-correction-real-cart-{375,1440}.png`: fuentes locales reales y nota preparada; ningún mensaje enviado.

## Pendientes y PR manual dev → qa

- [ ] Propietario: revisar diseño e interacción en qa y crear/promover el único PR manual.
- [ ] Verificar Android/iOS/Safari físicos, teclado/safe areas, zoom nativo y regreso desde WhatsApp; no enviar consultas de prueba reales.
- [ ] Antes de master: hosting/Cloudflare/fallback SPA y deuda histórica de dependencias. API pública no reserva stock ni ofrece garantía transaccional. No se declara producción validada.

Título: `fix(checkout): unificar entrega, indicaciones y resumen desplazable`

El checkout duplicaba la selección y colocaba la finalización en el resumen. Ahora entrega, pago, indicaciones opcionales y un único CTA están a izquierda; a derecha, Tu pedido renderiza todos los artículos en scroll propio con totales fuera de la zona desplazable. La edición abre el sidebar existente y sincroniza Zustand sin navegación. Notes viaja saneado y opcional en WhatsApp; motor, verificación previa, persistencia y Comprar se conservan.

Validación:218 tests, lint/build/diff check,24 combinaciones responsive, teclado/rueda/touch simulado/zoom CSS200%, dos pestañas, guardas y Cajora local real. Aviso de tamaño de build documentado. Creación de PR, promoción y publicación a cargo del propietario.
