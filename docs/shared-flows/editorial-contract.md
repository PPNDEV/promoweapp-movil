# Contrato editorial compartido

Revisión técnica: 3 de diciembre de 2026. Región de todas las funciones: `us-central1`.

## Reproducción y límites de la causa confirmada

El móvil de referencia (`integrations/promoweapp-movil`, commit `cb195274f56e1cd4188553c3d3fb0ffc0046725b`) enviaba `adminUpsertContent` con `nodeKey`, `kind`, `id`, `itemData` y `submissionId`; no enviaba `expectedRevision`. El backend web local anterior llamaba incondicionalmente a `assertExpectedRevision` antes de escribir la cola. Esa combinación produce `invalid-argument` y no crea ningún pendiente. El móvil borraba el borrador tras cualquier respuesta satisfactoria del callable, sin comprobar identificadores ni recibo durable.

Son incompatibilidades comprobadas entre esas fuentes locales. No acreditan, por sí solas, qué versión estaba desplegada ni la causa del incidente de producción. La aceptación remota requiere identificar la versión de Functions, proyecto, instancia RTDB, reglas y build instalado. No se ha desplegado producción para realizar estos ensayos.

El backend del repositorio móvil también separaba una marca `moderationDecision: "approve"` de la actualización pública posterior. Una interrupción entre ambas operaciones podía dejar una solicitud bloqueada; la decisión completa ahora usa una sola transacción RTDB, incluyendo publicación, recibo, auditoría e historial.

## Fuente de verdad y configuración

- Contenido público: `content/listings/{nodeKey}/{targetId}`. Se conservan los IDs utilizados por enlaces, favoritos y QR.
- Bandeja administrativa: `contentPending/{pendingId}`, exclusivamente propuestas pendientes.
- Recibo e historial privado canónico: `contentSubmissions/{ownerUid}/{pendingId}`.
- Índice servidor de resolución: `contentSubmissionOwners/{pendingId}`.
- Auditoría editorial durable: `editorialAuditEvents/{pendingId}-submit` y `{pendingId}-decision`. Contiene actor, acción, fecha e IDs; no conserva cargas ni datos de contacto en logs.
- Historial de versiones públicas: `contentHistory`, con los límites de retención existentes. Es distinto del historial de recibos del editor.
- Proyección en tiempo real: Firestore `editorSubmissions/{ownerUid}/submissions/{pendingId}`.
- Historial administrativo: Firestore `adminSubmissionIndex/{pendingId}`, solo administradores. Permite filtrar resultados aprobados/rechazados sin conservarlos en la cola pendiente.

Los emuladores usan solamente `demo-promoweapp`, instancia `demo-promoweapp-default-rtdb`, y los puertos de `firebase.emulators.json`. Web y móvil deben apuntar al mismo proyecto, región, instancia y bucket por entorno. `scripts/local-emulators.mjs` rechaza hosts no locales; los scripts de ensayo no utilizan credenciales de producción.

## Enviar o editar una publicación

`adminUpsertContent` admite un editor activo con claim `editor`, una sesión vigente y perfil coherente. El editor solo envía `kind: "listing"`; no modifica secciones ni publica directamente. Los administradores conservan la edición de secciones y la publicación directa mediante los contratos existentes.

```json
{
  "nodeKey": "hospedajes",
  "kind": "listing",
  "id": "hostal-ejemplo",
  "submissionId": "draft-ejemplo-00000001",
  "expectedRevision": null,
  "itemData": {
    "nombre": "Hostal de ejemplo",
    "descripcion": "Datos ficticios para una propuesta editorial",
    "precio": 25.5
  }
}
```

`submissionId` admite entre 16 y 64 caracteres alfanuméricos, guion y guion bajo. Debe generarse una vez por versión enviada y conservarse durante los reintentos. El servidor utiliza `SHA256(uid + ":" + submissionId)` como `pendingId`; un usuario no puede reutilizar el recibo de otro. Si se omite `id`, el servidor genera un `targetId` estable derivado del recibo.

Una creación nueva usa `expectedRevision: null`. Por compatibilidad, se permite omitir esta revisión únicamente cuando el destino todavía no existe. Una edición exige el hash de la versión pública obtenida con `adminGetContentState({kind:"listing",nodeKey,id})`. El servidor vuelve a comprobar propiedad y revisión dentro de la transacción. La versión publicada anterior permanece intacta durante la revisión y después de un rechazo.

Un reintento idéntico devuelve el mismo recibo incluso después de aprobar o rechazar. El mismo `submissionId` con datos, módulo o destino distintos devuelve `already-exists`; una corrección se envía con un identificador nuevo. Los clientes antiguos sin `submissionId` siguen funcionando, pero no pueden acreditar el mismo nivel de idempotencia entre invocaciones: deben actualizarse al contrato nuevo.

Los medios de un editor se crean con una clave nueva por intención; no se sobrescriben ni borran objetos ya cargados. Un reintento consulta y reutiliza la URL existente. Las reglas reservan actualización y borrado a administración y exigen `resource == null` en creación. Esta condición también cubre la clasificación de sobrescrituras como `CREATE` observada en el emulador de Firebase CLI 15.33. Las nuevas variantes de cliente se preparan por debajo de 150 000 bytes; los límites no certifican las imágenes históricas. El campo científico opcional `nombreCientifico` de Flora/Fauna y `ingredientes` de Gastronomía se conservan como texto y permiten traducciones ES/EN/PT.

Respuesta aditiva compatible:

```json
{
  "success": true,
  "ok": true,
  "durable": true,
  "receiptVersion": 1,
  "replayed": false,
  "pending": true,
  "id": "hostal-ejemplo",
  "targetId": "hostal-ejemplo",
  "pendingId": "hash-del-recibo",
  "submissionId": "draft-ejemplo-00000001",
  "estado": "pendiente",
  "revision": null,
  "reason": "",
  "createdAt": 1796328000000,
  "reviewedAt": null
}
```

`id` se conserva como alias de `targetId`. El éxito solo se devuelve después de leer el recibo desde la transacción confirmada. El cliente debe comprobar `durable`, versión, estado e igualdad de `submissionId`, `pendingId` y `targetId` antes de retirar el borrador. Un timeout o respuesta incompleta conserva el borrador y su adjunto local. La imagen ya cargada se reutiliza durante un reintento; no se inventa un nuevo envío para compensar una respuesta perdida.

## Decidir una propuesta

- `aprobarPublicacion({pendingId, expectedRevision?})`: solo administrador activo, verificado, con claim vigente. La revisión opcional del administrador complementa la base capturada al enviar. La base capturada siempre se verifica dentro de la transacción.
- `rechazarPublicacion({pendingId, reason})`: mismo permiso. `reason` es obligatorio y tiene hasta 500 caracteres.

La respuesta tiene el mismo formato de recibo: `estado` cambia a `aprobado` o `rechazado`, se añaden actor y fecha a su registro privado y una aprobación devuelve `revision` y `versionId`. La propuesta sale de `contentPending` en el mismo commit que su resultado durable. Un doble clic con la misma decisión devuelve el recibo anterior; una decisión contraria ya resuelta devuelve `failed-precondition`. Un fallo antes del commit conserva todos los datos anteriores; no existe un lock intermedio que deba completarse después.

Dos propuestas diferentes sobre la misma versión pública no pueden aprobarse sobrescribiéndose. La segunda encuentra una base obsoleta y devuelve `aborted` con `pending-content-conflict`. El administrador puede rechazarla con motivo; el editor carga la versión actual y la reenvía con un identificador nuevo.

Los pendientes anteriores a esta entrega se incorporan al historial privado por propietario, sin borrar los pendientes abiertos. Una creación antigua sin base puede resolverse si el destino sigue ausente. Una edición antigua sin base capturada necesita reenviarse sobre el contenido actual (`legacy-rebase-required`); no se atribuye retroactivamente una revisión que nunca fue guardada.

## Consultar recibos e historial

- `editorGetSubmission({submissionId})` o `editorGetSubmission({pendingId})` devuelve `{submission, receipt}` únicamente al editor dueño activo. Un envío ajeno se responde como `not-found`.
- `editorListSubmissions({estado?,nodeKey?,limit?,cursor?,submissionId?})` devuelve `{entries, submissions, nextCursor}`. `submissions` es un alias compatible con el móvil previo. El límite es 20, se filtra antes de paginar y `cursor` es el último `pendingId` de la página anterior dentro de esos mismos filtros.
- Cada entrada tiene `id: pendingId`, `pendingId`, `submissionId`, `targetId`, `kind`, `nodeKey`, `data`, `ownerUid`, `estado`, `reason`, `baseRevision`, `revision`, `createdAt`, `reviewedAt` y `receiptRevision`.
- Las fechas son números de milisegundos Unix, también en la proyección Firestore. Los estados de publicaciones son `pendiente`, `aprobado`, `rechazado`; los de reseñas usan `pendiente`, `aprobada`, `rechazada`.

El trigger `editorSubmissionProjection` lee el registro RTDB actual y reintenta la proyección. La vista del dueño y el índice administrativo se actualizan en la misma transacción Firestore. `receiptRevision` impide retroceder a un evento anterior; las escrituras idénticas se omiten, pero una vista ausente se repara aunque la otra ya sea idéntica. Los callables de consulta y decisión también reparan la proyección. Si Firestore no está disponible, el recibo RTDB continúa siendo consultable mediante el callable; el cliente informa el fallo recuperable del canal en tiempo real.

Los paneles leen `contentPending` para pendientes; los filtros administrativos de aprobados/rechazados/todos leen `adminSubmissionIndex`, con páginas de 20. El índice compuesto es `estado ASC, createdAt DESC`; la cola tiene índice RTDB `createdAt` para paginación con la clave como desempate. No se concede lectura a editores sobre el índice administrativo ni se usa una regla global de collection group para ampliar permisos.

Esta proyección controlada satisface la lectura en tiempo real desde Firestore sin cambiar la fuente pública existente de RTDB. Su equivalencia con la redacción de la ERS y las latencias en dispositivo/red requieren aceptación documentada del equipo. Los tiempos locales no acreditan los tiempos de un build instalado ni de producción. El recibo canónico se conserva para idempotencia; la retención y el crecimiento a largo plazo deben incluirse en la operación y el respaldo.

## Permisos y errores

Las reglas no permiten leer ni escribir directamente `contentSubmissions`, `contentSubmissionOwners`, `editorialAuditEvents` ni `contentHistory`, ni siquiera con un token administrativo. Las consultas se realizan mediante Functions. La proyección Firestore se lee por el propietario editor activo o un administrador autorizado; ningún cliente la escribe.

La bandeja RTDB exige claim administrativo, correo verificado, sesión menor de 24 horas y el espejo protegido `accessByUid` activo y coherente. El espejo se refresca desde perfil/Auth; no lo escribe un cliente. Una cuenta inactiva, revocada, un visitante o un editor ajeno carecen de acceso a operaciones y datos privados.

| Código | Causa recuperable o acción |
|---|---|
| `unauthenticated` | Iniciar sesión o renovar una sesión vencida/revocada. |
| `permission-denied` | Perfil inactivo, rol incoherente, verificación administrativa pendiente o destino ajeno. |
| `invalid-argument` | Módulo, ID, esquema, revisión, motivo o paginación inválidos. |
| `already-exists` / `submission-id-reused` | El identificador ya se utilizó con contenido diferente. Crear un envío nuevo. |
| `aborted` / `pending-content-conflict` | El contenido público cambió. Cargar la versión vigente antes de reenviar. |
| `failed-precondition` / `legacy-rebase-required` | Propuesta antigua de edición sin base: volver a cargar y enviar una nueva versión. |
| `failed-precondition` / `submission-already-reviewed` | Otra decisión ya fue confirmada. Mostrar su recibo actual. |
| `unavailable` / `receipt-unconfirmed` | No se confirmó un recibo; conservar el borrador y reintentar con el mismo ID. |
| `not-found` | No existe un recibo consultable para esa cuenta. |

`adminDeleteContent` es una modificación pública directa y está reservado a administradores. No se permite evitar la moderación eliminando una publicación aprobada como editor.

## Reseñas

`adminUpdateReviewStatus({id,estado,reason?,expectedEstado?})` guarda estado, auditoría y razón privada en una sola transacción Firestore. El rechazo requiere motivo. Para reabrir o cambiar una decisión anterior se envía `expectedEstado` desde la fila recién leída; decisiones concurrentes sobre una fila desactualizada devuelven `aborted`. Una repetición del mismo estado no duplica la auditoría.

La razón se conserva en `reviewModeration/{id}`, legible solo por administradores. Nunca se añade al documento público de una reseña aprobada. Solo las aprobadas se muestran y entran en promedios; el envío pendiente y la visibilidad posterior a la aprobación son pasos distintos.

`adminDeleteSurvey({id})` elimina una respuesta anónima y decrementa el total y los cuatro contadores correspondientes en la misma transacción que su auditoría. La reserva en `surveyDedup` se mantiene para impedir una segunda respuesta de esa instalación a la misma encuesta. Un borrado repetido no decrementa de nuevo; una inconsistencia de contadores impide el borrado y requiere reparación. Las respuestas legacy mantienen su eliminación sin modificar estadísticas del contrato anónimo. Las altas y cambios de acceso administrativos esperan la actualización del espejo RTDB antes de devolver su recibo.

## Despliegue coordinado y reversión propuesta

1. Revisar este conjunto de cambios, respaldar RTDB/Firestore/Storage y confirmar proyecto, instancia, bucket y región. No ejecutar una migración ciega contra producción.
2. Completar el espejo `accessByUid` para perfiles existentes con el procedimiento reversible de acceso. Verificar perfil, Auth, claim, verificación y `validAfter` antes de aplicar reglas más restrictivas.
3. Desplegar las funciones aditivas y el trigger, sus reglas e índices revisados, y comprobar con cuentas ficticias autorizadas antes de actualizar clientes. Los recibos anteriores necesitan backfill de ambas vistas. `scripts/backfill-shared-projections.mjs` es dry-run por defecto; la aplicación demo se verifica con `--project=demo-promoweapp --apply --report=...`. La ejecución real exige revisión/autorización independiente, respaldo previo de RTDB/Firestore y confirmación explícita del proyecto; no se ha ejecutado contra producción.
4. Actualizar web y builds móviles al recibo verificable, CAS de edición, motivo de rechazo y proyección de propietario. Comprobar recorridos cruzados y adjuntos.
5. Evitar ejecutar simultáneamente la versión antigua de moderación partida y la nueva sobre la misma cola. Revisar los pendientes antiguos sin base mediante el flujo de reenvío; no inventar la revisión ni borrar sus borradores.
6. Para revertir interfaz, conservar Functions y recibos aditivos mientras los clientes migran. No restaurar funciones que eliminan el historial o aceptan decisiones partidas sobre la nueva cola. Cualquier restauración de datos requiere un respaldo verificado y exclusión de escrituras; no se propone borrar la cola para revertir.

## Evidencias

- Regresión focal Node.js 22: `functions/test/editorialSubmissions.test.js`, `reviewModeration.test.js`, `publicationHistory.test.js`, `adminSchema.test.js` y `surveyDeletion.test.js` ([42 pruebas satisfactorias](evidence/editorial-unit.txt)).
- Ensayo real de contratos, adjuntos, reglas, concurrencia y proyección: `scripts/verify-shared-editorial.mjs`.
- Resultados y hashes: [editorial-integration.json](evidence/editorial-integration.json). La corrida inicial se conserva separada en [editorial-integration-initial.json](evidence/editorial-integration-initial.json); su primer recorrido excedió el objetivo local de bandeja de 2 segundos. No se oculta ese resultado al repetir ensayos con servicios ya iniciados.
- La [corrida tras recarga](evidence/editorial-integration-cold.json) conserva envío → bandeja 2745 ms y publicación 2886 ms; la carga inicial de una bandeja ya poblada fue 34/35 ms. La última corrida sin recarga registró carga inicial 7/9 ms, envío → bandeja 41–70 ms y publicación 57/59 ms. Son indicadores diferentes y locales, no un SLA de dispositivo/red ni garantía sobre todo arranque de Functions.
- La [prueba de borrado anónimo](evidence/survey-deletion-integration.json) verifica en emuladores conteos decrementados, deduplicación conservada y HTTP 409 al reenviar; repite el borrado sin doble decremento.
- El [backfill demo](evidence/projection-backfill-demo.json) procesó 7 perfiles y 36 recibos sin fallos. La [prueba de reglas del índice](evidence/admin-index-rules.json), reproducible con `scripts/verify-admin-index-rules.mjs`, observó lectura administrativa 200, otras lecturas 403 y todas las escrituras de cliente 403. Se conservaron los recibos canónicos y el contenido público.
- El [registro posterior al ensayo](evidence/editorial-post-run-ledger.json) separa los hashes de la corrida P0 y los cambios posteriores de acceso, integridad de encuestas y proyección administrativa. No reescribe los hashes originales como si todas las modificaciones hubieran participado en aquella corrida.
- El ensayo de una interrupción entre decisión y publicación se realiza mediante fallo inyectado antes del commit en la prueba unitaria; la implementación nueva no tiene una segunda escritura de publicación. La prueba de emuladores cubre carreras y reintentos reales sin interrumpir otros procesos de ensayo.

Permanecen como aceptación externa: identificar la versión de producción que presentó el incidente, los recorridos reales en Android/iOS instalados, cierre/reapertura y modo avión físicos, y las latencias sobre esos builds y redes. Los resultados del emulador no se etiquetan como ejecución de esas partes móviles.
