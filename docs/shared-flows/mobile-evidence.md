# Cliente móvil: cambios y evidencia de validación

Fecha de revisión: 3 de diciembre de 2026 (America/Guayaquil).

## Versión y fuentes

Se trabajó sobre la aplicación Expo real de `PPNDEV/promoweapp-movil`, revisión de origen `cb195274f56e1cd4188553c3d3fb0ffc0046725b`, en `integrations/promoweapp-movil/mobile`. No es una aplicación de reemplazo. La rama de integración es `codex/shared-flows-20261203`; el commit final del conjunto integrado lo registra la entrega general.

La línea base documental confirmada por el usuario es APP MOVIL en OneDrive: ERS revisión 3.0 aprobada y matriz CP-001–CP-015 cuyos estados originales son **Pendiente**. La ERS PDF tiene encabezados turísticos inconsistentes: se identifican por descripción y criterio de aceptación. RNF-01–06 constan en esa fuente; RNF-07/08 del prompt requieren una fuente o acuerdo adicional y no se inventan criterios.

## Correcciones del flujo editorial

- El envío usa `adminUpsertContent` en `us-central1`, con `kind: listing`, ID público estable, `submissionId` y `expectedRevision` explícita. La edición consulta `adminGetContentState`; un borrador cuya versión publicada cambió permite comparar y actualizar su base antes de reenviar.
- La cola local conserva borradores por UID. Persiste la URL del adjunto antes de invocar el servidor y solo retira el borrador tras un recibo `receiptVersion: 1`, `durable: true`, con `submissionId`, `targetId`, `pendingId` y estado coincidentes. `editorGetSubmission` permite recuperar un resultado cuya respuesta se perdió.
- Los errores permanentes de payload no se convierten en éxito usando un recibo anterior. Los errores de validación o conflicto conservan la propuesta como borrador para corregirla. La sincronización procesa los envíos por orden de creación y detiene la cola ante un fallo, conservando los restantes.
- Storage usa un objeto inmutable por UID, módulo y `submissionId`. Antes de subir se consulta `getDownloadURL`: un objeto existente se reutiliza; solo `storage/object-not-found` permite crear. Un error de permisos o red conserva el borrador. Se evitan sobrescrituras de fotografías ya aprobadas.
- Las nuevas fotografías se optimizan y comprueban en bytes para quedar por debajo de 150 KiB, cumpliendo también el límite editorial de 500 KiB. No se declara que los medios históricos cumplan estos límites.
- El editor consulta su historial paginado de 20 registros con filtros, motivo y referencia de revisión. La proyección privada Firestore despierta la consulta filtrada, sustituyendo el sondeo de 15 segundos.
- El administrador mantiene la bandeja pendiente en RTDB `contentPending`. Las vistas cerradas y globales usan `adminSubmissionIndex` privado en Firestore, con páginas de 20; las decisiones llaman a los mismos callables que la web. Las tarjetas muestran ID, adjunto, estado y motivo.
- La edición directa administrativa añade CAS al crear, editar y borrar. Galería utiliza su ruta y esquema propios (`content/galeria`, `kind: galeria`, `url`), conservando las rutas de catálogo `content/listings/{nodeKey}/{id}`.

## Otros recorridos compartidos

La gestión de roles utiliza `adminListUsers` y `adminUpdateUserRole`; se retiró la escritura directa de roles desde Firestore. El antiguo componente de solicitudes reutiliza la bandeja real de `solicitudes_editores`, sin consultar `pending_posts` ni eliminar documentos directamente.

La autenticación conserva SecureStore en nativo, comprueba `auth_time` para una duración máxima de 24 horas y reacciona a la renovación del token. El perfil activo y el claim deben coincidir antes de mostrar un panel privilegiado. La verificación de correo es obligatoria para administración; un editor activo autorizado puede entrar y enviar sin tener el correo verificado, igual que en web y servidor. La navegación se reinicia al cambiar de UID o rol. Se incorporó el recorrido real de reenviar y comprobar verificación de correo para el bloqueo administrativo. Una renovación del token no extiende la antigüedad de la sesión.

La encuesta móvil utiliza exclusivamente `submit_anonymous`, `surveyId`, identificador aleatorio de instalación, respuestas, idioma y token anti-bot. Se eliminaron nombre, identificación y comentario libre de ese recorrido. El puente reCAPTCHA usa la acción `survey_submit`; el token de ensayo solo se usa con el proyecto demo y su proveedor de emulación. Las estadísticas administrativas leen `surveyStatistics/satisfaccion-v1` y exportan las mismas cinco columnas CSV que la web: `surveyId,question,value,count,percentage`. Los registros históricos del formulario anterior no se presentan como parte de ese total anónimo.

Las reseñas públicas se consultan solo con `estado: aprobada`; el promedio y número total se calculan mediante agregación del conjunto aprobado completo, nunca sobre una página de 20. El listener de esa página refresca la agregación; una modificación de un registro fuera de la página observada puede requerir reabrir el detalle. La actualización de todos los agregados ante cambios fuera de la página requiere una proyección adicional o una estrategia de invalidación y no se acredita como SLA global.

Push incorpora consentimiento, identificador de instalación, segmentación, renovación y baja. La prueba de administración de suscripciones se guarda en SecureStore; las bajas de tokens anteriores que fallen conservan su prueba para reintento. El toque de una alerta solo acepta rutas internas y abre un destino público. El panel consulta las últimas 20 campañas persistidas con título, segmento, fecha, estado, aceptadas, rechazadas e indicador de simulación; no muestra tokens ni tickets. Una campaña aceptada por el proveedor no se presenta como una recepción confirmada en el dispositivo y los fallos no disparan reenvíos automáticos.

Se añadieron páginas de 20 en catálogo, ingredientes y nombre científico, agrupación de más de diez marcadores, fotografía en la ficha del mapa, flash del escáner QR y acceso por QR a la encuesta. Los favoritos mantienen IDs, contacto y horarios, con depuración a 30 días y límite de 50 MiB para sus datos locales. La preferencia inicial de idioma sigue el dispositivo cuando es ES/EN/PT y la selección manual persiste. Los contenidos utilizan las traducciones disponibles del catálogo compartido.

## Rutas para comprobar por rol

| Rol | Recorrido |
| --- | --- |
| Visitante | Inicio → Catálogo → detalle → favorito, reseña o encuesta; pestañas Mapa y QR; Ajustes para idioma, tema y avisos. |
| Solicitud de editor | Ajustes → acceso a negocios → solicitud de cuenta. El éxito de la solicitud no inicia una sesión ni activa la cuenta. |
| Editor | Acceso a negocios → iniciar sesión → Crear publicación → Guardar borrador o enviar a revisión. Historial filtra pendientes, aprobadas y rechazadas; las decisiones cerradas permiten editar o reenviar. |
| Administrador | Inicio → Moderar publicaciones → aprobar o rechazar con motivo. Contenido → módulo → creación, edición y retirada directa; Usuarios para roles; solicitudes para activar cuentas; encuestas y campañas desde Inicio. |
| Ambos perfiles internos | Ver portal turístico mantiene accesibles catálogo, mapas, favoritos, reseñas y encuesta. |

## Entorno y resultados de desarrollo

El entorno de pruebas del móvil usa `EXPO_PUBLIC_USE_FIREBASE_EMULATORS=true`, proyecto fijo `demo-promoweapp`, región `us-central1` y los mismos cinco emuladores del backend canónico. Los puertos son Auth 22099, Functions 22001, Firestore 22080, RTDB 22000 y Storage 22199. `127.0.0.1` corresponde a Expo web/iOS Simulator; Android Emulator necesita `10.0.2.2` y un dispositivo físico la IP LAN autorizada del equipo.

| Validación | Resultado y límite |
| --- | --- |
| `npm run typecheck` | Aprobado: TypeScript estricto sin errores. |
| `npm run test` | 18 pruebas de desarrollo aprobadas: recibos, respuesta perdida, errores permanentes, reintento de adjuntos inmutables, aislamiento de sesión, orden, CAS, destinos push, CSV, caducidad y paridad de acceso por rol, retención de favoritos y agrupación de mapa. Son pruebas del protocolo con dependencias controladas, no pruebas físicas. |
| `expo export --platform all` | Se generaron bundles web, Android e iOS. Son exportaciones JavaScript/Hermes; no constituyen APK/IPA firmados o instalados. La entrega general conserva la huella de la exportación final. |
| Interfaz Expo web en emuladores | El agente principal completó cuatro decisiones cruzadas: propuesta web aprobada en Expo Web; propuesta originada en Expo Web rechazada desde web con motivo; corrección y reenvío desde Expo Web aprobados desde web; edición originada en web rechazada en Expo Web conservando la versión pública anterior. Se comprobaron los mismos identificadores y los estados compartidos, la vista administrativa de aprobadas y el cierre de sesión. El editor activo sin correo verificado pudo entrar tras corregir la regresión del cliente, sin modificar la cuenta de ensayo. Un borrador Expo Web sobrevivió a una recarga; esto no demuestra cierre y reapertura nativos. También se comprobó guardar, abrir y quitar un favorito en la web. Véase [evidencia de recorridos cruzados](evidence/ui-cross-client.json). |
| Detector de interfaz Impeccable | La revisión mecánica del conjunto inicial de pantallas modificadas no encontró incidencias. No sustituye contraste medido, lector de pantalla o revisión en dispositivo. Se conservó el sistema visual existente. |

Un fallo del servidor de desarrollo se reprodujo en su log: Metro iniciado con `CI=1` no incorporaba archivos de servicio nuevos y devolvía un error de resolución al cargar el bundle. Se reinició sin CI, se regeneró el índice y se comprobó HTTP 200 del bundle antes de repetir la prueba visual. Esto no se atribuye al incidente de producción.

## Aceptación que sigue pendiente

No se ejecutaron pruebas con dos dispositivos físicos, modo avión/cierre/reapertura nativos, cámara o QR físico, GPS exterior, consumo de batería/datos, tiempo de arranque instalado, recepción push con la app cerrada o exportación mediante la hoja de compartir nativa. Las mediciones ≤2/3/5/10 segundos y los CP con partes nativas siguen sujetos a los builds y dispositivos correspondientes. Tampoco se acredita cobertura del 50 %, complejidad <10 o un análisis completo de accesibilidad por haber pasado TypeScript y pruebas del protocolo.

La revisión visual confirmó la corrección de la reseña contextual. El control del navegador se interrumpió y el auxiliar de Windows detuvo la actividad; la comprobación visual final de la encuesta y las demás verificaciones P1 de interfaz nativa permanecen pendientes. No se infiere su aprobación a partir de los recorridos editoriales o de las pruebas de servidor.

**Compatibilidad iOS:** Expo SDK 58 exige iOS 16.4+, mientras la ERS pide iOS 14+. Es una desviación que debe resolverse o aprobarse; cambiar únicamente el deployment target no demuestra compatibilidad. Android SDK 58 soporta Android 7+, incluyendo la base Android 9+ de la ERS, pero faltan las pruebas físicas. Fuente: [tabla oficial de compatibilidad de Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/#support-for-android-and-ios-versions).

La arquitectura conservada utiliza Firebase SDK, callables, RTDB y una proyección Firestore controlada, frente a la restricción documental de consumir exclusivamente REST. Los avisos nativos usan Expo Push Service; la equivalencia con el registro FCM directo indicado por la ERS requiere aceptación del equipo. El opt-in explícito conserva la decisión del usuario sobre notificaciones.

Se requieren configuración de distribución EAS, credenciales Android/iOS de prueba, configuración del proveedor de correo, aprobación de desviaciones, revisión contra el Manual de Marca y aceptación del GAD para cerrar la conformidad completa. No se han desplegado estos cambios en producción ni modificado los estados originales de las matrices documentales.
