# F2 — Integración local y cierre de validación mayorista

Fecha: 2026-11-29 (Argentina; algunas evidencias llevan 2026-11-30 UTC).

## Base y alcance

- Rama comprobada: `dev`. Base: `5f1c98464becb1317ce7cb69344c37e1d68466e2`. Árbol inicialmente limpio.
- F1 implementó política dinámica AMOUNT/QUANTITY, unidades canónicas, carrito v5, reconciliación y presentación. Su historial permanece en `wholesale-amount-quantity-catalog-validation.md`.
- F2 cambia únicamente la expectativa del saludo general en `client/tests/whatsapp.test.cjs`: elimina el emoji heredado. Conserva las comprobaciones del número configurado, wa.me, encoding y único parámetro text. El mensaje comercial real ya estaba sin emoji y no se modificó.
- Otros archivos de F2: este informe, `docs/tasks.md` y `docs/project-state.md`. Sin cambios al motor, API, persistencia, precios, backend, dependencias ni configuración.
- Sin operaciones Git de escritura, ventas, pedidos, cambios de inventario ni mensajes enviados.

## Ambiente confirmado por el propietario

El propietario confirmó que **no existe un host QA desplegado**. Se trabaja sobre dev local: frontend `http://localhost:5173` y Cajora `http://localhost:3000/api/public`. La falta de dominio indicada históricamente en F1 queda aclarada por esta confirmación; no se debe seguir solicitando un host inexistente.

La rama Git qa no equivale a un ambiente desplegado. Consulta de metadatos GitHub: PR [#87 dev → qa](https://github.com/abraham4284/catalogo-web/pull/87) fusionado; revisión qa `2ad2f790bbc6eb79e4fe14722dc941a9edc0e3e9`, master `9d9b83fd86cd28d469441593de904c8e18898be5`. La corrección F2 aún está sin commit en dev y requiere promoción manual. No se consultó la API comercial de producción para probar.

## Validación automática

Ejecutada desde client:

| Comando | Resultado |
| --- | --- |
| `node --test tests/whatsapp.test.cjs` | 10/10 |
| `node --test tests/*.test.cjs` | 162/162 |
| Suites wholesale-dynamic, cart-revalidation-lifecycle, pricing, cart, catalog, wholesale-visual y wholesale-info | 104/104 |
| `npm run lint` | Aprobado |
| `npm run build` | Aprobado |
| `git diff --check` | Sin errores de whitespace |

Los conteos específicos son subconjuntos de la suite completa, no pruebas adicionales. La discrepancia heredada 161/162 registrada en F1 queda resuelta por el único cambio de test de F2. No se incorporaron solicitudes iniciales ni cambios al bundle de la aplicación.

## Contrato público real local

Lectura HTTP y parsing con los esquemas reales del proyecto:

| Path bajo `/api/public` | HTTP | Evidencia |
| --- | --- | --- |
| `/catalog` | 200 | wholesaleEnabled=true, criterio QUANTITY, mínimo cantidad=3; mínimo importe=50000 inactivo |
| `/catalog/products?page=1&limit=12` | 200 | Doce productos parseados con unitType=UNIT y precios públicos |
| `/catalog/products/aceite-karseell-premium` | 200 | idProduct=93 y unitType=UNIT coinciden con listado |

La prueba lee la política de Cajora; no introduce un mínimo en el código. No acredita unidades medidas reales ni política AMOUNT en el negocio actual.

El primer intento de navegador desde localhost:5175 recibió HTTP 200 sin Access-Control-Allow-Origin para ese origen. Cajora sí permite localhost:5173. Se usó el servidor dev existente en 5173, sin modificar CORS, variables ni servidores del propietario. No es un fallo del contrato de pricing. En el smoke definitivo no hubo errores JS ni fallos de red distintos de cancelaciones net::ERR_ABORTED por navegación/efectos dev (19, registradas por separado).

## Smoke del frontend con Cajora real local

Edge con contexto aislado y almacenamiento propio, sin interceptar API. Viewports 320, 375, 390, 768 y 1440 px, altura 900:

- Quince combinaciones de ancho y cantidad: 1 y 2 UNIT minorista; 3 UNIT mayorista según mínimo leído del API.
- Aceite Karseell Premium: totales 21900, 43800 y 44700 respectivamente. Al llegar a 3 unidades aplica 14900 por unidad aunque 44700 sea menor que el mínimo AMOUNT inactivo.
- Dos unidades del producto anterior y una de Adaptador USB C Redondo califican juntas; todas las líneas usan precio mayorista.
- Progreso, valor ARIA, singular/plural, total y texto preparado en WhatsApp coherentes. URL inspeccionada sin abrir ni enviar mensajes.
- Ajustar cantidad no dispara una nueva consulta de producto; eliminación de ítem operativa. Sin overflow horizontal.
- Capturas 375/1440 inspeccionadas visualmente: resumen, precios y controles legibles, sin superposición relevante.

## Smoke aislado con fixtures

Preview local en 127.0.0.1:5175 con API interceptada, separado del negocio real. Pruebas en los mismos cinco anchos:

- QUANTITY: 1/3, 2/3, desbloqueo en 3/3; resumen, side-cart y WhatsApp consistentes. Activación de cantidad por teclado Enter y cierre del panel por Escape.
- AMOUNT: candidato 48000 frente a mínimo 50000 conserva minorista aunque haya tres UNIT. Las pruebas puras cubren cruce del umbral, cálculo con precios mayoristas y redondeo.
- Combinación 2 UNIT + 1 KG no suma tres unidades elegibles; 3 UNIT + KG puede calificar si todas las líneas tienen precio mayorista. Una línea sin precio mayorista mantiene toda la compra minorista.
- Política inválida o wholesaleEnabled=false mantiene minorista y no presenta progreso mayorista.
- Hidratación v3/v4/v5 conserva cantidad y bloquea checkout mientras reconcilia; unidad histórica UNIT cambiada a KG no obtiene descuento indebido.
- Error 503 bloquea checkout; retry recupera. Stock reducido y cambio a encargo bloquean checkout del carrito. Suites específicas cubren cancelación y snapshots obsoletos.
- Dos pestañas sincronizan cantidades: una consulta de reconciliación en la receptora y ningún bucle; editar cantidad en la pestaña activa no consulta el producto de nuevo.
- Home mantiene orden ocho productos + categorías + cuatro productos; búsqueda y filtro conservan query y reinician scroll. Ficha entra en scroll cero con breadcrumb antes de la imagen. Contacto conserva dirección Congreso 1504. Footer tiene un solo iframe lazy; no se vuelve a verificar el servicio Maps remoto. FAQ conserva contexto de encargo 30/70.

Esta evidencia no implica cambios a la política comercial real ni validación de KG/AMOUNT en un QA desplegado. No reemplaza navegación física Android/iOS/Safari, pendiente sin aceptación explícita de ese riesgo.

## Evidencia reproducible

Artefactos de la sesión en `C:/Users/Abrah/.codex/visualizations/2026/10/01/01a0f4d0-0ee0-7c52-8453-0a514659d862/` (fuera del repositorio):

- `f2-local-http.cjs` / `f2-local-http.json`: contrato HTTP real y parsing.
- `f2-real-local.cjs` / `f2-real-local.json`: casos con API real, red y cancelaciones; capturas `f2-real-local-375.png` y `f2-real-local-1440.png`.
- `f2-fixtures.cjs` / `f2-fixtures.json`: matriz aislada; capturas `f2-fixture-quantity-*`, `f2-fixture-unlocked-*` y `f2-fixture-amount-*` para los cinco anchos.
- `f2-origin5175-failure.json`: intento inicial con origen no permitido; `f2-github-state.json`: metadatos de ramas/despliegues.

## Gates y veredicto

| Gate | Estado |
| --- | --- |
| Expectativa WhatsApp corregida sin modificar mensaje real | Aprobado |
| Suite, lint y build | Aprobado |
| Contrato y smoke con Cajora local real | Aprobado localmente |
| Migración, políticas alternativas y fallos | Aprobado con fixtures/suites |
| Contrato API QA desplegada | No aprobado: ambiente no provisionado, confirmado por propietario |
| Smoke VITRUNO QA desplegado con corrección F2 | No aprobado: ambiente no provisionado; promoción manual F2 pendiente |
| Android/iOS/Safari físicos | Pendiente; riesgo no aceptado explícitamente |

**GO para el cierre técnico local de F2. NO-GO para recomendar qa → master bajo los gates del documento de alcance.** No hay un defecto de código pendiente detectado en esta validación; faltan los gates externos anteriores. No se redacta una aprobación ni PR a master.

Próximo paso: el propietario registra los cambios y los promueve manualmente dev → qa. Si más adelante se dispone de QA desplegado, ejecutar allí contrato y smoke sobre la revisión promovida; si se decide trabajar únicamente con entornos locales, acordar expresamente otros criterios de liberación antes de aprobar producción. No se requiere aportar otro dominio para completar el trabajo local ya realizado.
