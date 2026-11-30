# F3 — Auditoría final y gate de liberación mayorista

Fecha: 2026-11-29, Argentina. Los timestamps de ejecuciones posteriores a las 21:00 locales corresponden al 30/11 UTC.

## Decisión

**GO para preparar el PR manual qa → master bajo excepción operativa expresa del propietario.** No significa producción desplegada ni validada. El propietario aceptó ambos riesgos consultados (ausencia de staging y Android/iOS/Safari físicos pendientes), sujeto a auditoría/pruebas locales y plan posterior, y reiteró que él realiza la subida a master. Codex no crea, fusiona ni despliega el PR.

F2 concluyó NO-GO con los criterios anteriores. Esta decisión F3 lo sustituye únicamente para el candidato y las excepciones aquí documentadas; no reescribe el resultado histórico ni aprueba otros trabajos.

## Candidato exacto

Árbol inicialmente limpio y rama local dev, comprobados antes de editar. Metadatos GitHub consultados de nuevo:

| Revisión | SHA |
| --- | --- |
| dev local y remoto, base probada | `882439ade3bf01dbaab9afa6d6b8cb0f87ef379f` |
| qa candidato | `065e966db0ee589c375f66af01454f1e8fd04425` |
| master previo | `9d9b83fd86cd28d469441593de904c8e18898be5` |
| merge base master...qa | `eb61d38405ea4d1f8bc6566cf85e69d3281e1b33` |

- [PR #87](https://github.com/abraham4284/catalogo-web/pull/87): F1 fusionada en qa, merge `2ad2f790bbc6eb79e4fe14722dc941a9edc0e3e9`.
- [PR #88](https://github.com/abraham4284/catalogo-web/pull/88): F2 fusionada en qa, merge `065e966db0ee589c375f66af01454f1e8fd04425`.
- dev y qa comparten árbol `758e29ee66f0c6d1fb841392aed4313015ad9bfd`: la ejecución sobre dev verifica el contenido exacto del candidato qa, con configuración local.
- master y merge base comparten árbol `3a23462484ef4b85fb626f5a3d1114860a5fa783`. Por ello el diff de tres puntos también describe la diferencia de contenido frente al master actual. GitHub informa diverged, 4 commits delante y 40 detrás: no se interpreta como conflicto funcional.
- Diff inspeccionado: 38 archivos, 22 de aplicación, 9 de pruebas y 7 de documentación, correspondientes a F1+F2. Sin cambios de dependencias, backend, SQL, SEO, Home, footer ni Contacto. No se ejecutó un merge de prueba ni se afirma mergeabilidad futura; el propietario revisará el PR real.
- En qa: cero statuses y cero check-runs. El estado agregado pending sin ejecuciones **no es un test fallido ni un check aprobado**. La evidencia ejecutada es local.

F3 solo añade/actualiza documentación: este informe, texto de PR, tasks, project-state y la excepción en decisions. Motor F1 y test corregido F2 intactos. Estos documentos nuevos requieren commit/promoción manual dev → qa antes de incorporarlos al PR; cualquier cambio funcional posterior invalida la equivalencia probada y exige nueva revisión.

## Auditoría de implementación

`features/cart/domain/pricing.ts` y `shared/utils/wholesale-policy.ts` seleccionan una sola política activa. QUANTITY suma quantity solo de UNIT, exige unidades conocidas y cantidades seguras; AMOUNT suma importes a precio mayorista con redondeo por línea. Todas las líneas necesitan precio mayorista válido. Política inválida/apagada mantiene RETAIL; overflow/subtotal inválido no habilita checkout. No hay cálculo de condición de cliente desde cookies/localStorage: el catálogo es anónimo; la persistencia conserva artículos, no un Customer.pricingTier.

`cart.storage.ts` invalida confianza en unidad al hidratar v3/v4/v5, conserva selección/cantidades válidas y migra a v5. Hook/composición de revalidación verifican identidad y huella comercial antes de publicar resultados, abortan/ignoran respuestas viejas y bloquean WhatsApp hasta reconciliar productos. La cantidad no pertenece a la huella: editarla no repite consultas. El listener storage ignora ecos idénticos. Fallo de política conserva minorista; fallo de producto bloquea checkout hasta retry correcto.

El saludo general real y su test conservan el texto vigente sin emoji y la construcción segura por configuración/wa.me. WhatsApp recibe las mismas líneas efectivas que el resumen. Stock y encargos mantienen sus gates; consulta por encargo y anticipo 30/70 no se alteran.

## Quality gates ejecutados en F3

Desde client, sobre la base dev anterior, sin cambios de código:

| Ejecución | Resultado |
| --- | --- |
| `node --test tests/*.test.cjs` | 162 tests, 162 pass, 0 fail/cancelled/skipped |
| `npm run lint` | Exit 0, sin diagnósticos |
| `npm run build` | Exit 0, TypeScript y Vite correctos, 495 módulos, sin warnings |
| Build normal final tras smoke fixture | Exit 0; principal 447.31 kB, gzip 141.14; CSS 61.33 kB |
| `git diff --check` | Sin errores de whitespace |

No se sustituyeron ejecuciones por resultados históricos. Las suites wholesale-dynamic, pricing, cart, cart-revalidation-lifecycle, wholesale-visual/info y WhatsApp forman parte de los 162 tests.

| Caso solicitado | Evidencia F3 y resultado |
| --- | --- |
| 1/2 UNIT bajo mínimo 3; 3 UNIT; 2 A + 1 B | Tests y smoke real: RETAIL/RETAIL/WHOLESALE; combinado WHOLESALE |
| 2 UNIT + KG; 3 UNIT + KG | Tests y fixture: RETAIL / WHOLESALE completo si todas las líneas tienen precio |
| Una línea sin mayorista | Tests y fixture: RETAIL total |
| AMOUNT bajo/igual/sobre mínimo | Tests 49999.99/50000/50000.01: RETAIL/WHOLESALE/WHOLESALE; fixture de 48000 bajo 50000 |
| Mínimo inactivo alto; tipo inválido/apagado | Tests y fixture: solo criterio activo, cierre seguro |
| v3/v4/v5; UNIT → KG; cambios comerciales | Tests/hook real y fixture: sin descuento anticipado, reconciliación antes de checkout |
| 503, retry, respuesta obsoleta/cancelada | Tests/hook y fixture: checkout bloqueado hasta éxito vigente |
| Stock reducido/encargo | Tests y fixture: checkout bloqueado, sin alterar inventario |
| Progreso/ARIA, singular/plural, totales WhatsApp | Tests y smoke real/fixture correctos |
| Dos pestañas | Fixture: una revalidación receptora, sin bucles; cambio local de cantidad sin request |
| Responsive y regresión | Edge 320/375/390/768/1440, sin overflow ni errores JS; Home 8+categorías+4, búsqueda/filtro, scroll/breadcrumb, Contacto, un Maps lazy, FAQ encargo |

## Integración real local repetida

Frontend existente `http://localhost:5173`; API `http://localhost:3000/api/public`. No se arrancaron ni cambiaron los servidores del propietario. GET negocio, listado page=1&limit=12 y detalle `aceite-karseell-premium`: **HTTP 200/200/200**, parsing con schemas reales del frontend. Política efectiva: enabled=true, QUANTITY, mínimo cantidad=3, importe inactivo=50000. Listado/detalle coinciden en unitType=UNIT, priceSale, priceWholesale, stockAvailable y availabilityStatus para idProduct 93.

Smoke Edge aislado sin interceptar API: quince casos cantidad/ancho, total real 21900/43800/44700 para 1/2/3 unidades del primer SKU; combinación de dos SKU, eliminación, ARIA y WhatsApp preparado correctos. Ningún mensaje enviado. Cero pageerrors; 19 net::ERR_ABORTED esperados por navegación/efectos dev registrados aparte, sin otros fallos de red. Fixture separado en preview 5175 con API interceptada; no acredita que existan KG ni AMOUNT activos en el negocio real. Google Maps externo bloqueado en ese harness; se verifica estructura/único iframe lazy, no funcionamiento remoto del mapa.

No hay staging, confirmado por el propietario. La configuración local contiene solo localhost para Cajora; no se identificó una URL API productiva confiable en configuración actual. **GET de API producción no ejecutado**: no se adivinó host ni se infirió del dominio SEO. La sincronización SQL/DB es confirmación del propietario, no comprobación propia. Hosting/CORS/red real y móviles físicos siguen sin comprobar, dentro del riesgo aceptado; no se afirma integración productiva ni Safari real.

Artefactos fuera del repo en `C:/Users/Abrah/.codex/visualizations/2026/10/01/01a0f4d0-0ee0-7c52-8453-0a514659d862/`: `f3-candidate.json`, `f3-local-http.cjs/json`, `f3-real-local.cjs/json`, `f3-fixtures.cjs/json` y capturas `f3-real-local-*`, `f3-fixture-quantity-*`, `f3-fixture-unlocked-*`, `f3-fixture-amount-*`. Se inspeccionaron capturas de la ejecución; evidencia local no portátil si no se conserva esa carpeta.

## Matriz de salida

| Gate | Estado |
| --- | --- |
| F1/F2 presentes en qa; diff frente a master acotado | Aprobado |
| Tests/lint/build y contrato/smoke local real | Aprobado |
| Matriz mayorista/migración/fallos | Aprobado, distinguiendo fixtures |
| Staging | No aplica por excepción expresa; ambiente no existente |
| Android/Chrome, iOS/Safari físicos | Pendiente, riesgo expresamente aceptado |
| API productiva read-only | No ejecutado: URL no identificada; comprobación condicional no disponible |
| Checks remotos | No ejecutados; sin CI acreditada, gates locales aprobados |
| Plan postdeploy y mecanismo de reversión | Identificados abajo; ejecución exclusiva del propietario |
| Commit/promoción docs F3, revisión/merge/despliegue | Pendientes, acciones manuales del propietario |

No hay gates técnicos fallidos detectados. GO limitado al candidato y preparación manual, con riesgos aceptados; no es certificación de producción.

## Verificación manual inmediata y dispositivos

Responsable: propietario. Antes de publicar: revisar diff final y conflictos en GitHub, confirmar que solo se incorporó documentación F3 después del árbol probado, conservar referencia al despliegue anterior y comprobar acceso al mecanismo de reversión. Confirmar valores de build/API en Railway sin exponer secretos.

Después de la promoción manual: verificar SHA activo y carga/refresco directo de Home, catálogo, ficha y carrito; comprobar fallback SPA, HTTPS/CORS y GET públicos de negocio/listado/detalle desde la API realmente configurada. Comparar precios/unidad y política efectiva sin asumir un mínimo fijo. En Android/Chrome e iOS/Safari, agregar 1/2/3 UNIT (o umbral recibido), combinar SKU, disminuir/eliminar, recargar y verificar conservación/reconciliación; revisar foco/teclado, progreso, filtros, footer y abrir WhatsApp sin enviar. Revisar producto agotado/encargo y anticipo 30%; no modificar datos del negocio para forzar casos. Registrar hora/SHA/resultados; si falla contrato, total, checkout o navegación crítica, detener la liberación y activar reversión.

## Reversión identificada y límites

Metadatos públicos GitHub acreditan despliegue exitoso `8074245500` de Railway, entorno `Vitruno-catalogo / production`, sobre master anterior `9d9b83fd86cd28d469441593de904c8e18898be5` (success 2026-11-26T01:49:22Z). Es evidencia de plataforma/revisión, no prueba de la API ni de variables actuales.

Railway permite volver a un despliegue previo desde Service → Deployments → menú del despliegue → Rollback; sujeto a retención. También documenta Redeploy de una revisión existente. Ver [documentación oficial](https://docs.railway.com/deployments/deployment-actions). Antes de promover, el propietario comprueba disponibilidad real de esas acciones para la revisión anterior; no se inspeccionó su panel privado ni se garantiza la retención del plan. Si no están disponibles, mantener NO-GO operativo hasta disponer de una revisión recuperable. No se ejecutó rollback, redeploy ni reversión Git.

Precaución: el frontend previo espera Cart v4 y trata v5 como versión desconocida, por lo que puede mostrar carrito vacío y reemplazarlo en la siguiente mutación. Rollback no incluye migración descendente ni garantiza preservar ese carrito. Conservar una copia privada del estado de prueba antes de ensayar reversión; no restaurar manualmente v5 en el frontend viejo ni prometer recuperación de carritos de visitantes. Una imagen anterior puede restaurar variables propias del despliegue: revisar compatibilidad con Cajora vigente. No revertir DB, stock ni SQL por esta entrega de frontend. Tras recuperar la versión anterior, repetir lectura de catálogo, rutas y consulta minorista, y coordinar la corrección por el flujo manual dev → qa → master.
