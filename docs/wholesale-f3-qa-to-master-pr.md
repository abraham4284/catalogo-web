# feat(storefront): habilitar política mayorista AMOUNT/QUANTITY con carrito v5 y validación F2/F3

Texto para PR manual: base `master`, head `qa`. No se creó ni fusionó un PR. GO documental de F3 con excepción operativa expresa del propietario; completar checklist manual antes de publicar.

## Problema y resultado

El catálogo calculaba elegibilidad solo por importe. Ahora consume de Cajora una única condición activa, AMOUNT o QUANTITY, con mínimo dinámico; QUANTITY cuenta únicamente productos vendidos por UNIT. Todas las líneas necesitan precio mayorista para aplicar WHOLESALE a toda la compra. El catálogo sigue siendo anónimo y no identifica clientes mayoristas desde almacenamiento local.

Cart v5 migra selecciones/cantidades válidas de v3/v4 e invalida confianza en unidades persistidas hasta reconciliar con Cajora. Cambios de unidad/precio/stock y respuestas obsoletas no habilitan checkout anticipado. Resumen, progreso accesible y WhatsApp usan el mismo cálculo efectivo; sincronización entre pestañas evita ecos. Stock/encargos y anticipo 30/70 se conservan.

F2 alinea la expectativa del test con el saludo comercial existente sin emoji; no cambia el mensaje ni construcción de URL. F3 audita el candidato, repite pruebas e incorpora plan operativo; no modifica el motor.

## Candidato y archivos

- F1 PR #87 y F2 PR #88 fusionados en qa.
- qa auditada: `065e966db0ee589c375f66af01454f1e8fd04425`; dev probada: `882439ade3bf01dbaab9afa6d6b8cb0f87ef379f`. Árbol idéntico `758e29ee66f0c6d1fb841392aed4313015ad9bfd`.
- master previo: `9d9b83fd86cd28d469441593de904c8e18898be5`. Diff F1/F2: 38 archivos (22 app, 9 tests, 7 docs); merge base tiene el mismo árbol que master. Divergencia histórica no demuestra conflicto; revisar mergeabilidad real en GitHub.
- Contratos: shared schemas/types/utils y catalog schemas/types; cálculo/UI/persistencia en features/cart; reconciliación y composición en app; gate en CartPage y FAQ en storefront-content.
- Sin nuevas dependencias, cambios de backend, SQL, inventario, SEO, Home, footer o Contacto.
- Documentos F3 se añaden por promoción manual posterior desde dev: confirmar que el diff nuevo sea solo documental. Si cambia código, repetir auditoría y actualizar SHA/resultados antes de aprobar este PR.

## Validación repetida el 2026-11-29 (Argentina)

| Gate | Resultado |
| --- | --- |
| Suite completa | 162/162; 0 fallas, cancelados o skips |
| ESLint / TypeScript / build Vite | Aprobados; sin warnings |
| API local real + schemas | Negocio/listado/detalle HTTP 200; QUANTITY=3 UNIT; unidad, precios, stock y disponibilidad coincidentes |
| Navegador con Cajora real | 15 combinaciones cantidad/ancho; SKU combinados, progreso/ARIA, totales WhatsApp, edición y eliminación correctos |
| Fixtures/suites | AMOUNT bajo/igual/sobre mínimo, UNIT+KG, falta de precio, política inválida/apagada, migración v3/v4/v5, 503/retry, stock/encargo, respuestas viejas |
| Responsive | Edge 320/375/390/768/1440; sin overflow ni pageerrors |
| Pestañas | Sin bucles; una reconciliación receptora y sin requests por editar cantidad local |
| Regresión | Home, búsqueda/categorías, ficha/breadcrumb/scroll, Contacto, un Maps lazy y FAQ operativos en fixture |
| CI remota | Sin statuses/check-runs ejecutados; no se presenta como CI verde |

Detalles, límites y evidencias: [informe F3](wholesale-f3-release-gate-validation.md). Los 19 aborts de navegación/efectos dev se registraron aparte; no hubo otros fallos de red en integración real.

## Excepciones aceptadas y riesgos

El propietario aceptó expresamente publicar sin staging y con Android/iOS/Safari físicos pendientes, sujeto a pruebas locales y verificación posterior, reservándose la promoción manual. No hay QA web desplegada. Configuración actual solo identifica Cajora localhost:3000/api/public: API de producción no consultada ni acreditada; sincronización DB/SQL informada por propietario, sin inspección propia. Persisten riesgos de hosting/CORS, red real y dispositivos. Esta aprobación no afirma frontend ya desplegado ni WhatsApp enviado.

## Checklist manual del propietario

- [ ] Promover documentación F3 dev → qa y comprobar que no haya cambios funcionales posteriores al árbol probado.
- [ ] Revisar diff/mergeabilidad real y aprobar manualmente este PR.
- [ ] Confirmar configuración API/build de producción, revisión anterior recuperable y acceso a Rollback/Redeploy en Railway; si no hay mecanismo disponible, no publicar.
- [ ] Promover/desplegar por el mecanismo habitual y comprobar SHA activo.
- [ ] Verificar rutas directas, HTTPS/CORS y GET negocio/listado/detalle en la API realmente configurada; contrastar unidad/precios/stock y condición activa.
- [ ] Ejecutar Android/Chrome e iOS/Safari: cantidades hasta umbral, SKU combinados, progreso/totales, edición, recarga/persistencia, teclado/foco y apertura WhatsApp sin enviar.
- [ ] Revisar filtros, Home, ficha, footer y encargo 30/70; registrar resultado y revisión.

## Rollback

Ante totales/contrato/checkout incorrectos o navegación crítica rota, el propietario detiene liberación y restaura el último despliegue correcto en Railway. Referencia comprobada: deployment GitHub `8074245500`, master previo `9d9b83fd86cd28d469441593de904c8e18898be5`, success. [Railway documenta Rollback/Redeploy](https://docs.railway.com/deployments/deployment-actions); disponibilidad sujeta a retención y comprobación manual previa. Revisar variables restauradas y compatibilidad API; no tocar DB/SQL/inventario.

Volver al frontend v4 puede vaciar carritos v5 y sobrescribirlos en la siguiente mutación; no hay migración descendente ni recuperación garantizada de selecciones. Conservar estado privado del carrito de prueba antes de ensayar rollback. Repetir smoke de rutas/catálogo/consulta después de revertir y corregir por el flujo dev → qa → master, sin reescribir historial. Ninguna acción de publicación o reversión fue ejecutada por Codex.
