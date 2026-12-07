# F2.5 — Combos v2, precios duales y skeletons

Fecha: 2026-12-07. Implementación local en `dev`, sin publicación.

## Base y alcance

- Antes de editar: `dev`, árbol limpio, HEAD `ff2f89b3fec022aa964ed5d262e031f4bf5c450a`.
- Referencias locales qa `c1594071ce16c3f48fce329ae12d32b459009dfe` y master `4efd22ddfc9bcdf7f97e100da0dc1601aab53858`: mismo árbol `c99107663adaa13084d911b598c06369f9995e27`. No se acredita sincronización remota.
- Contrastados en lectura contracts.md, fixtures públicas F2.5 y public-commercial.service.ts del checkout local del productor. Su HEAD desplegado es información del propietario, no una verificación remota de esta tarea.
- Sin cambios de backend, SQL, configuración, dependencias, motor de pricing, almacenamiento, checkout, WhatsApp o Pixel. Sin suites ni migraciones del productor.

## Archivos y comportamiento

Rutas relativas a `client/` salvo documentación:

| Archivos | Responsabilidad |
| --- | --- |
| `src/shared/commercial/bundle.schema.ts` | DTO v2 estricto separado del snapshot histórico; cuatro modos y commercialSavings nullable. |
| `src/features/catalog/schemas/bundle.schemas.ts` | Envelopes lista/detalle y constante de contrato. |
| `src/features/catalog/api/catalog.api.ts` | contractVersion=2 tipado, conservando señales, errores y dedupe con params. |
| `src/features/cart/schemas/cart.schemas.ts` | Snapshots antiguos/mode:null compatibles sin exigir metadatos de red. |
| `src/features/catalog/utils/bundle-commercial-savings.ts` | Ventaja informativa del backend, guardas y HALF_UP. |
| `src/features/catalog/components/BundleCard.tsx` | Badge AHORRÁ X%, precios duales sin tachado y explicación en detalle. |
| `src/features/catalog/components/BundleSkeletons.tsx` | Skeletons de tarjeta, grilla y detalle con componente existente. |
| `src/pages/combos/CombosPage.tsx`, `BundleDetailPage.tsx` | Carga visual y copy comercial CUSTOM_PRICES. |
| `tests/bundles-v2.test.cjs`, `commercial-discovery.test.cjs`, `commercial-runtime.cjs`, `fixtures/f25-public-{list,detail}.json` | Contrato portable del productor y regresiones de transporte, UI, economía y persistencia. |
| `docs/tasks.md`, `docs/project-state.md`, este informe | Estado y evidencia. |

Los cuatro modos son FIXED_PRICE, AUTO_RETAIL, AUTO_WHOLESALE y CUSTOM_PRICES. canonicalMode debe coincidir con mode y contractVersion debe ser 2. Home, navegación/existencia, listado, detalle y revalidación del carrito usan los dos métodos centrales v2; sin consultas nuevas por tarjeta. Productos/negocio conservan parámetros.

commercialSavings es la única comparación entre tiers mostrada. Fixture: minorista35.000, mayorista23.390, ventaja11.610/33,17% → **AHORRÁ 33%**. El ahorro interno del tier de1.990/7,84% no se muestra como esa ventaja. Son valores de fixture, no precios actuales del negocio.

No hay badge ante null, política deshabilitada, tier inelegible, igualdad/inversión, vencimiento o redondeo a0%. El schema admite porcentaje0 porque el productor puede redondear diferencias pequeñas a cero; la UI lo oculta. La comparación no se recalcula ni descuenta del precio efectivo.

Storage sigue en v6. Combos anteriores sin campos v2 y mode:null conservan cantidades y requieren verificación; CUSTOM_PRICES también persiste. Los metadatos nuevos no entran al snapshot. La confianza comercial sigue obteniéndose mediante revalidación.

Skeleton inicial: ocho placeholders, mismas columnas2/3/4, aria-busy, estado sr-only, contenido aria-hidden no interactivo y reduced motion sin pulso. Búsqueda/página no muestran resultados anteriores como actuales. Refresh conserva tarjetas; error/retry/vacío separados. Detalle incluye imagen/composición skeleton sin acciones ni fotos ficticias.

## Validaciones ejecutadas

- PASS: `node --test tests/bundles-v2.test.cjs tests/commercial-discovery.test.cjs tests/cart-commercial.test.cjs`: **38/38**.
- PASS: `node --test tests/*.test.cjs`: **226/226**, sin fallos, cancelaciones ni skips.
- PASS: `npm run lint`, `npm run build`, `git diff --check`.
- Build final normal: principal505,08kB/gzip158,51kB; skeleton lazy2,05kB/gzip0,61kB. Permanece aviso de chunk >500kB; no bloquea build.
- Fixtures: cuatro modos, DTO inválido, HALF_UP, guardas, v6 histórico/CUSTOM y cantidades. Un combo RETAIL35.000; dos WHOLESALE46.780. Stock0/vencimiento bloquean cotización; WhatsApp coincide sin doble descuento.
- Edge con fixtures en320/375/390/768/1024/1440: columnas2/2/2/3/3/4, ocho skeletons, reduced motion, búsqueda/página, error/retry/vacío, refresh sin reemplazar primera card DOM, detalle, Home, sidebar y checkout. Cero consultas de detalle por tarjeta y cero errores JS.
- Smoke completo con fixtures:112 GET públicos y un handoff interceptado antes de red. SDK Pixel simulado con consentimiento: InitiateCheckout una vez, sin Purchase. Sin GET ni window.open al pulsar enlace preparado. Build normal restaurado después de simulación.
- API local real `localhost:3000/api/public`:12 GET con cliente real, todos HTTP200/no-store. Verificación final: un CUSTOM_PRICES y dos AUTO_WHOLESALE, todos v2; solo lecturas.
- UI local real `localhost:5173`:28 GET públicos, combos siempre contractVersion=2;375/1440 sin overflow ni errores JS. Combo Belleza + Aceite Karseell Premium: seis productos físicos, candidato83.500 y total WHOLESALE **82.755**. Persistencia y WhatsApp preparado coherentes; observaciones sin GET. No se abrió ni envió WhatsApp real.

Evidencias en `C:/Users/Abrah/.codex/visualizations/2026/10/01/01a0f4d0-0ee0-7c52-8453-0a514659d862/`: `f25-smoke.cjs/json`, `f25-real-local.cjs/json`, capturas `f25-skeleton-{375,1440}.png`, `f25-combos-{375,1440}.png`, `f25-detail-{375,1440}.png`, `f25-real-combos-{375,1440}.png`, `f25-real-cart-1440.png`.

## Checklist QA

- [x] Contrato v2, cuatro modos y ventaja fiel al backend.
- [x] Históricos v6/CUSTOM, cantidades, tier, stock/vigencia y WhatsApp.
- [x] Skeletons accesibles y seis anchos; Home/productos/checkout/Pixel sin regresión observada.
- [x] Tests, lint/build y aviso de tamaño documentados.
- [ ] Propietario: revisar diff y promover manualmente dev → qa.
- [ ] Android/iOS/Safari físicos, red móvil y hosting/headers/fallback SPA del entorno publicado autorizado.
- [ ] Verificar configuración/catálogo desplegados antes de promoción manual qa → master. Pruebas locales no acreditan producción ni stock transaccional.

Sin commits, PR, merges ni despliegues. Publicación a cargo del propietario.

## Texto propuesto para PR dev → qa

**Título:** feat(catalog): integrar combos v2, precios duales y skeletons

Los combos CUSTOM_PRICES quedaban fuera de las lecturas sin versión explícita. Lista y detalle negocian ahora contractVersion=2 en todas las superficies y muestran la ventaja mayorista informada por Cajora, con minorista secundario sin tachado.

Se agregan skeletons accesibles al listado/detalle y se conserva el carrito v6 histórico, calificación mayorista, importes efectivos y WhatsApp. Sin cambios de backend, dependencias ni configuración.

Validación:226/226 pruebas completas,38/38 focalizadas, lint/build y smoke en seis anchos, más API/UI local real. Aviso existente de chunk >500kB. Pendientes dispositivos físicos/hosting y revisión manual antes de master.

- [x] Contrato, persistencia y economía cubiertos.
- [x] Accesibilidad/responsive y regresiones locales verificadas.
- [ ] Revisión/promoción por el propietario; sin autorización automática a master.
