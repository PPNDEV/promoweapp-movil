# Contrato de servicios compartidos

Revisión: 3 de diciembre de 2026. Este documento describe el backend canónico del repositorio consolidado, utilizado por `frontend/` y `mobile/`. Las funciones se ejecutan en `us-central1`. Los contratos editoriales de publicaciones y sus recibos se detallan en [editorial-contract.md](editorial-contract.md).

Las evidencias son de desarrollo y emuladores, con transportes de correo/push simulados cuando así se indica. No acreditan una recepción real, un despliegue productivo ni los CP móviles completos. La versión final, sus hashes y los bundles se identifican en el manifiesto de entrega.

## Arranque del demo desde un clon limpio

Después de instalar las dependencias bloqueadas de raíz, `functions/`, `frontend/` y `mobile/`, ejecutar **`npm run prepare:demo` antes de iniciar emuladores y sembrar**. Ese comando crea únicamente la configuración local de Functions y sus secretos de ensayo cuando faltan; conserva los archivos existentes y no prepara credenciales productivas.

El orden es `prepare:demo` → `npm run emulators` → esperar servicios listos → `npm run seed:emulators` en otra terminal. El sembrado reemplaza datos base del catálogo demo: se utiliza al preparar el entorno, no mientras otros recorridos comparten la sesión. Luego activar por separado `VITE_USE_FIREBASE_EMULATORS` para web y `EXPO_PUBLIC_USE_FIREBASE_EMULATORS`/host para Expo. `prepare:demo` no activa esos flags de cliente. Las instrucciones completas y puertos están en [deployment-review.md](deployment-review.md).

Los proveedores del demo registran correo y push como **simulados**; no envían correo ni avisos reales. Los cambios de esta entrega **no se han desplegado en producción**. La exportación Expo produce bundles; **no se han generado APK ni IPA**. Los pasos de cada rol se encuentran en [role-manuals.md](role-manuals.md).

## Transporte y compatibilidad HTTP

| Ruta de Hosting | Función HTTP exportada | Uso y respuesta |
|---|---|---|
| `POST /api/survey` | `submitSurvey` | Encuesta nueva `submit_anonymous` o contratos anteriores diferenciados por `action`. |
| `POST /api/reviews` | `submitReview` | Reseña pública que entra pendiente de moderación. Éxito HTTP 201. |
| `POST /api/contact` | `submitContactMessage` | Mensaje a bandeja administrativa. |
| `POST /api/visits` | `countVisit` | Conteo de página/sesión con identificadores seudónimos. |
| `GET /api/visits` | `countVisit` | Totales públicos agregados de páginas y sesiones; no expone registros individuales. |

`firebase.json` conserva las reescrituras hacia servicios Cloud Run de esas funciones. Los clientes conectados reutilizan los mismos destinos; los ensayos de emulador usan el endpoint directo del emulador de Functions y no prueban una reescritura productiva por haberlo invocado.

Las peticiones HTTP usan JSON, origen permitido y un `requestId` de correlación. Los fallos habituales son HTTP 400 por datos/CAPTCHA, 403 por origen no autorizado, 409 por duplicado, 415 por tipo de cuerpo, 429 por límite y 503 por configuración necesaria ausente. Un fallo de red no se presenta como una confirmación. Los logs de aplicación registran códigos e identificadores y omiten cuerpos, tokens y datos personales.

Los callables se invocan con el SDK Firebase mediante `httpsCallable(functions,nombre)`. El SDK incorpora la sesión y devuelve `data`; no debe sustituirse una respuesta fallida por éxito local. Códigos relevantes: `unauthenticated`, `permission-denied`, `invalid-argument`, `already-exists`, `failed-precondition`, `aborted`, `resource-exhausted`, `unavailable` e `internal`.

## Encuesta anónima nueva

El recorrido actual de web y móvil usa `submitSurvey` con este esquema. El ejemplo es ficticio y no contiene credenciales:

```json
{
  "action": "submit_anonymous",
  "surveyId": "satisfaccion-v1",
  "installationId": "instalacion-ejemplo-0001",
  "answers": {
    "usability": 5,
    "design": 4,
    "information": 3,
    "foundInformation": "si"
  },
  "captchaToken": "token-obtenido-por-el-cliente",
  "locale": "es"
}
```

`captchaToken` representa un valor temporal recibido del proveedor; nunca se guarda en un archivo de configuración o log. El servidor admite exclusivamente las claves del esquema nuevo. No recibe nombre, identificación, correo, teléfono, comentario libre ni un identificador de hardware. `installationId` es un seudónimo aleatorio de instalación, de 16–128 caracteres alfanuméricos/guion/guion bajo. El cliente conserva su valor localmente; el servidor no lo persiste en bruto.

Las tres valoraciones son enteros de 1–5. `foundInformation` admite `si`, `parcialmente` o `no`; `locale` admite ES/EN/PT mediante `es`, `en` o `pt`. Se valida la presencia de las cuatro respuestas y se rechazan claves adicionales. El `surveyId` actual es `satisfaccion-v1`.

El servidor verifica reCAPTCHA v3: acción `survey_submit`, hostname autorizado, resultado satisfactorio y puntuación ≥0,5. La configuración anónima utiliza `SURVEY_CAPTCHA_PROVIDER`, `SURVEY_CAPTCHA_SECRET` y `SURVEY_CAPTCHA_HOSTNAMES`, separada del proveedor de los formularios anteriores. Un proveedor sin puntuación no acredita el criterio anónimo y la configuración incorrecta impide el envío. El proveedor de emulación solo funciona cuando el runtime es un emulador y el proyecto es exactamente `demo-promoweapp`.

### Persistencia y deduplicación

Una sola transacción Firestore crea la respuesta, reserva la deduplicación y actualiza los contadores:

| Colección | Contenido y permiso |
|---|---|
| `encuestas_satisfaccion/{responseId}` | Respuesta `schemaVersion:2`, encuesta, respuestas, idioma, fechas y correlación. Lectura administrativa; no es un registro público. |
| `surveyDedup/{digest}` | Reserva por encuesta/instalación y referencia de respuesta. Solo servidor. El digest es HMAC-SHA256 con `IP_HASH_SECRET`; no almacena la instalación en bruto. |
| `surveyStatistics/{surveyId}` | `total` y `questions` con conteos por opción de cada pregunta. Lectura administrativa y escritura de servidor. |

Dos envíos concurrentes de la misma instalación y encuesta generan una respuesta aceptada y un HTTP 409 `duplicate-response`. Una instalación nueva puede responder a la misma encuesta; el seudónimo no representa una identidad personal compartida entre dispositivos. Borrar datos locales puede originar otra instalación: este mecanismo se combina con CAPTCHA y límites, no demuestra identificación infalible de una persona.

Éxito: `{ok:true,status:"registrada",state:"registrada",surveyId,responseId,requestId}`. El servidor no devuelve respuestas privadas de otra instalación. Un secreto de deduplicación ausente devuelve un error de configuración, sin guardar una respuesta sin reserva.

`adminDeleteSurvey({id})`, reservado a administración, elimina la respuesta anónima y decrementa el total y sus cuatro contadores en la misma transacción que su auditoría. La reserva `surveyDedup` se conserva; un reenvío sigue devolviendo 409. Repetir el borrado no vuelve a decrementar. Contadores ausentes o incoherentes detienen el borrado para revisión. Las reglas de la colección deniegan creación, actualización y borrado directos de cliente; el callable mantiene la integridad incluso para una cuenta administrativa.

### Estadísticas y exportación

Web y móvil leen el mismo documento `surveyStatistics/satisfaccion-v1`; cada opción se calcula sobre el `total` de esa encuesta. La suma de conteos por pregunta corresponde al total. El porcentaje se obtiene como `count / total × 100`, manejando el total cero y haciendo explícito el redondeo al mostrarlo. El CSV común contiene `surveyId,question,value,count,percentage`, con dos decimales para el porcentaje.

La prueba de contadores no acredita, por sí sola, una gráfica legible ni actualización visual ≤2 s. Las pruebas de UI y dispositivo deben identificar build, pantalla, respuesta de origen y momento de actualización.

### Transición del formulario anterior

Se conservan las acciones `legacy_submit` y `submit` para consumidores antiguos. `legacy_submit` usa valoración/comentario; `submit` mantiene sus campos de visitante, identificación y contacto, con deduplicación mediante hash. **Ese recorrido anterior no es la encuesta anónima nueva** y sus registros no se mezclan con el total v2 ni se presentan como libres de datos personales. La retirada de ese contrato y el tratamiento del histórico requieren una transición revisada.

`send_otp` y `verify_otp` siguen devolviendo `otp-not-configured`; no se afirma que exista un servicio OTP operativo. El nuevo formulario no utiliza OTP.

## Solicitud y activación de editor

`solicitarCuentaEditor` es un callable público protegido por validación, límite y CAPTCHA. Recibe los campos `nombre`, `email`, `password`, `ruc`, `negocio`, `isla`, `categoria`, `telefono` y `captchaToken`; los valores sensibles se transmiten únicamente por el transporte autorizado. El RUC tiene 13 dígitos y se valida según el formato/algoritmo implementado; no se acredita una consulta automática al SRI. Las contraseñas se entregan a Firebase Auth, sin persistirlas en perfiles o solicitudes.

La solicitud crea Auth **deshabilitado**, claim `visualizador`, perfil `active:false` y estado `pendiente_ruc`. Firestore conserva `usersPublic`, `usersPrivate` y `solicitudes_editores` de acuerdo con sus permisos; el RUC y el contacto de la solicitud no son públicos. Se crea un aviso interno en `adminNotifications` y, si hay destinatarios configurados, un mensaje de correo en `notificationOutbox`. La respuesta es `{success:true,requestId,status:"pendiente_ruc",active:false}`. No inicia sesión ni habilita publicación.

Administración resuelve con:

- `aprobarSolicitudEditor({uid})`.
- `rechazarSolicitudEditor({uid,motivo})`; el motivo tiene 3–280 caracteres.

Auth y Firestore no comparten transacción. La operación registra primero una decisión durable con `decisionStatus:"provisioning"`; la misma decisión puede reanudarse y una decisión contraria se rechaza. Después actualiza claims y habilitación de Auth, confirma perfil/solicitud/auditoría y espera el espejo de acceso. Aprobar deja rol `editor`, cuenta habilitada y perfil activo; rechazar conserva la cuenta deshabilitada, perfil inactivo y revoca su sesión.

Una decisión ya completada es un recibo histórico. Su repetición devuelve `replay:true` y **no vuelve a cambiar Auth, claims o perfil**: no reactiva una cuenta suspendida después de su aprobación. Una interrupción en `provisioning` se revisa y se reanuda con el mismo UID/decisión, sin crear otra cuenta ni eliminar la solicitud.

Los cambios posteriores de usuario pasan por `adminCreateUser`, `adminUpdateUserRole`, `asignarRol` o `adminDeleteUser`, con sus validaciones administrativas. Los recibos esperan el refresco del espejo. Un administrador debe estar activo, verificado y tener un claim coherente; el sistema protege al último administrador viable. La verificación administrativa y las credenciales las gestiona el titular de la cuenta.

## Correo de solicitud y activación

`deliverEditorNotification` se activa al crear `notificationOutbox/{messageId}`. La colección está protegida por servidor: conserva destinatario, asunto y texto privados para entregar el mensaje. La aplicación no los coloca en logs. El proveedor implementado es Resend, con `MAIL_API_KEY` como secreto y `MAIL_FROM` como configuración de servidor; `EDITOR_NOTIFICATION_RECIPIENTS` define destinatarios administrativos.

| Estado | Significado |
|---|---|
| `queued` | Hay un mensaje registrado para intentar su transporte. |
| `sending` | Intento con un lease de 60 s y contador durable. |
| `accepted` | El proveedor aceptó la petición y devolvió un identificador. No acredita recepción en el buzón. |
| `pending_configuration` | Falta una configuración necesaria; no se envió como si estuviera operativo. |
| `failed` | Se agotaron los intentos permitidos o hace falta intervención. |
| `requires_review` | Un resultado incierto superó la ventana interna segura de reintento. |
| `simulated` | Transporte de emulador; no se envió correo real. |

El handler admite hasta cinco intentos, usa una clave de idempotencia estable por `messageId` y conserva `firstAttemptAt`. Transcurridas 23 horas desde el primer intento no repite una entrega incierta automáticamente: pasa a revisión para evitar reenviarla fuera de la ventana del proveedor. El cuerpo y el destino no se cambian mientras se conserva ese identificador.

Un mensaje marcado `pending_configuration` no se vuelve a ejecutar solo por editar después una variable: el trigger es de creación. Su recuperación requiere revisión y reproceso operativo autorizado, manteniendo el ID y comprobando los recibos del proveedor. No se interpreta `queued`, `simulated` o `accepted` como cumplimiento del correo recibido en ≤5 min de la ERS. Esa aceptación exige configuración real y medición en el destinatario.

## Sesión, roles y espejo RTDB

Firebase Auth renueva sus ID tokens de corta duración; un ID token normalmente dura alrededor de una hora. La política de esta entrega limita la **sesión** a 24 horas desde `auth_time`, incluso cuando se renueva el token. Al alcanzar el límite se requiere autenticación nueva. Renovar el token para obtener claims actualizados no reinicia `auth_time`.

La ERS indica expiración a 24 h y renovación automática. Esta implementación preserva la renovación ordinaria de Firebase y exige nuevo login a las 24 h; esa interpretación debe acordarse como desviación/precisión del criterio documental, sin afirmar que se cambió la duración interna de los ID tokens de Firebase.

`verifyRole` comprueba perfil activo, rol permitido, igualdad con el claim, antigüedad de sesión, estado real de Auth y revocación. Administración requiere además correo verificado. `sincronizarMiRol` toma el rol del perfil protegido, actualiza el claim cuando corresponde y refresca la proyección; no acepta un rol elegido libremente por el cliente.

RTDB no puede consultar un perfil Firestore en sus reglas. `syncUserAccessProjection` y `refreshUserAccess` mantienen `accessByUid/{uid}` con `active`, `role`, `emailVerified`, `validAfter` y `sourceVersion`. La versión deriva del timestamp de Firestore y se compara en una transacción RTDB: un evento antiguo no sobrescribe una fuente nueva; a igualdad de fuente, un acceso inactivo no vuelve a activo; `validAfter` no retrocede. El trigger lee el estado actual, no confía en un payload antiguo del evento.

El espejo no se escribe desde un cliente. La bandeja RTDB exige claim/verificación/sesión vigentes y proyección activa/coherente, con denegación si faltan datos. La publicación y los recibos privados continúan pasando por Functions. Antes de activar reglas más estrictas en un proyecto existente debe completarse y verificarse el backfill de acceso; no se amplían permisos para ocultar una proyección ausente.

## Avisos nativos y Web Push

### Registro, renovación y baja

`registerPushToken` admite visitantes sin sesión y perfiles activos autenticados. El cliente nuevo envía:

| Campo | Contrato |
|---|---|
| `provider` | `expo` o `webpush`. El valor por defecto conserva `expo`. |
| `consent` | `true`, después de una decisión explícita y del permiso del SO/navegador. |
| `installationId` | Seudónimo aleatorio estable de instalación, 16–128 caracteres permitidos. |
| `token` | Solo Expo; valor obtenido del proveedor, nunca registrado en logs. |
| `subscription` | Solo Web Push; `endpoint` HTTPS y claves `p256dh`/`auth` de la suscripción del navegador. |
| `platform`, `locale` | Plataforma e idioma admitidos por el contrato. |

Respuesta: `{success:true,subscriptionId,manageToken}`. El servidor guarda el token/suscripción en `pushTokens`, solo accesible por servidor, y un hash de la prueba de gestión. `manageToken` es una prueba sensible: el cliente la conserva en su almacenamiento apropiado y la reutiliza para la baja del visitante; no la publica ni la incluye en reportes.

`unregisterPushToken({subscriptionId,manageToken})` desactiva la suscripción. Una cuenta propietaria puede retirar su propio registro; el visitante demuestra posesión de la prueba. Una prueba ajena no permite retirar otro dispositivo. Una renovación conserva el consentimiento y retira el registro anterior cuando corresponde; un fallo de baja conserva la prueba para reintentar. Un aviso de proveedor `expired-subscription` desactiva el destino afectado.

Compatibilidad: un cliente Expo anterior que omite a la vez consentimiento e instalación puede recibir `consentUpgradeRequired:true`. Ese registro queda identificado como `legacy-client`; no se presenta como una acreditación nueva de consentimiento explícito. `ENFORCE_PUSH_CONSENT` impide nuevos registros legacy cuando se activa. La transición requiere inventariar y actualizar o retirar los registros históricos; activar la variable no certifica por sí solo el consentimiento de los ya existentes.

### Campañas y segmentación

`adminSendPushNotification({campaignId?,title,body,segment,data})` requiere administrador activo y verificado. Título: hasta 100 caracteres; cuerpo: hasta 500. `campaignId` tiene 8–128 caracteres permitidos y debe conservarse ante una respuesta incierta.

- `turistas`: visitante/visualizador, incluidos destinos sin UID.
- `editores`: editor y administrador, conforme al contrato implementado.
- `todos`: todos los destinos activos elegibles.

El envío consulta perfiles/Auth actuales para destinos con UID y excluye cuentas inactivas o deshabilitadas; no decide el segmento únicamente por un rol antiguo guardado en el token. Registra `pushCampaigns`, auditoría y recibos de transporte. Los sumarios de campaña se leen solo por administración, con vistas de historial de 20 entradas; ningún cliente los escribe. Los tokens y los recibos internos de transporte mantienen sus restricciones privadas.

Una campaña con el mismo ID y cuerpo idéntico devuelve su resultado anterior si ya terminó. El mismo ID con otro cuerpo devuelve `already-exists`. Una campaña `sending` o fallida requiere revisar su resultado antes de repetir: no se dispara automáticamente otra campaña para compensar una respuesta perdida.

La respuesta distingue `accepted`, `rejected`, `simulated`, `total`, `status` y `deliveryConfirmed:false`. `completed` o aceptación del proveedor no significan recepción confirmada por el dispositivo. En demo el transporte se marca `simulated`; no usa esa simulación para acreditar FCM/APNs/Web Push ni los objetivos de 5/10 segundos.

### Destinos, proveedor y protección de red

Web Push valida endpoint HTTPS, host de proveedor permitido, claves con formato/tamaño esperados y ausencia de credenciales, puerto o fragmento. No entrega al cliente una capacidad de enviar peticiones a una URL arbitraria del servidor. La notificación utiliza rutas internas; los clientes restringen la apertura a destinos públicos del mismo sitio/aplicación, sin navegar a un origen externo suministrado en el mensaje.

El transporte nativo usa Expo Push Service. Su equivalencia con el registro FCM directo indicado en la ERS requiere aceptación del equipo. Las credenciales nativas y el proyecto EAS se verifican en builds instalados. Web Push usa `WEB_PUSH_PRIVATE_KEY`, `WEB_PUSH_PUBLIC_KEY` y `WEB_PUSH_SUBJECT`; solo la clave pública llega al navegador como `VITE_WEB_PUSH_PUBLIC_KEY`. La configuración ausente produce un resultado de error, sin desactivar validaciones ni fingir recepción.

## Reseñas, contacto y visitas

`submitReview` conserva nombre, identificación de entrada, objetivo estable, isla, opinión de 10–600 caracteres y valoración 1–5. La identificación se usa para la deduplicación HMAC por objetivo; no se guarda en bruto en la reseña. No se debe atribuir a este contrato anterior la prohibición de datos personales propia de la encuesta anónima nueva.

La reseña se crea pendiente y solo una aprobada puede ser pública o entrar en el promedio. `adminUpdateReviewStatus({id,estado,reason?,expectedEstado?})` guarda estado, motivo privado y auditoría atómicos. El motivo de rechazo está en `reviewModeration`, solo administrativo. Ambos clientes deben calcular el promedio sobre el conjunto aprobado completo, no solo sobre una página; la invalidación visual de agregados fuera de la página observada se registra como límite en [mobile-evidence.md](mobile-evidence.md).

Contacto admite `nombre`, `correo`, `mensaje` y CAPTCHA; persiste una bandeja `mensajes_contacto` de lectura administrativa. Marcar leído y borrar requieren privilegios y los contratos administrativos correspondientes. Visitas conserva únicamente los agregados públicos y los índices técnicos seudónimos; los registros internos no se abren por consultar un contador global.

## Configuración y evidencia

No se incluyen valores de secretos, destinatarios, tokens ni credenciales en este documento. Los nombres de configuración y el orden seguro de transición están en [deployment-review.md](deployment-review.md).

Ver [services-integration.json](evidence/services-integration.json), [survey-deletion-integration.json](evidence/survey-deletion-integration.json), [backend-unit-final.txt](evidence/backend-unit-final.txt), [acceptance-matrix.md](acceptance-matrix.md) y el manifiesto final. Los resultados móviles físicos, CAPTCHA real, correo real, recepción push y aceptación de desviaciones siguen requiriendo evidencia propia.

Referencia de la duración y revocación de sesión Firebase: [Manage User Sessions](https://firebase.google.com/docs/auth/admin/manage-sessions). Las decisiones concretas de 24 h, permisos y recuperación son las implementadas en las fuentes canónicas, no una modificación de las garantías del proveedor.
