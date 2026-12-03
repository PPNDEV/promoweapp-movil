# Recorridos web compartidos

Revisión local: 3 de diciembre de 2026. Este documento describe los cambios del cliente web; no acredita un despliegue ni la aceptación en dispositivos.

## Publicación y moderación

- `/login`: acceso con Firebase Auth. Una solicitud de editor pendiente no inicia sesión automáticamente y su cuenta permanece deshabilitada hasta la activación administrativa. La sesión editorial expira a las 24 horas desde `auth_time`, aunque se renueve el ID token. El servidor y las reglas son la autoridad de acceso.
- `/registro-editor`: solicitud con RUC y confirmación de revisión; conserva el contrato existente `solicitarCuentaEditor`.
- `/admin/publicaciones`: espacio de una cuenta editorial activa. Permite crear y editar publicaciones individuales propias de Gastronomía, Hospedaje, Transporte, Eventos, Actividades y Flora y fauna. El inicio del panel de editor abre este espacio. Las secciones institucionales y la publicación directa siguen reservadas a administración.
- El envío genera un ID público estable y un `submissionId` independiente. Lee la revisión vigente mediante `adminGetContentState`, prepara opcionalmente una foto y llama a `adminUpsertContent` con `kind:'listing'`. En reintentos por respuesta perdida conserva el mismo envío y reutiliza el adjunto ya confirmado. No limpia el formulario sin un recibo durable versión 1 que concuerde con `submissionId`, `pendingId`, `targetId` y estado.
- Un error de validación libera el formulario. Un resultado incierto bloquea los campos y ofrece **Reintentar y confirmar**, evitando reenviar una carga distinta con el mismo identificador. La web requiere conexión; su borrador vive en memoria mientras la página siga abierta. No declara persistencia offline.
- El historial de propietario usa la proyección Firestore `editorSubmissions/{uid}/submissions`, con estado y motivo de rechazo privados. La primera página de cada estado se actualiza en tiempo real. Las páginas históricas usan el cursor del callable `editorListSubmissions` y permiten **Actualizar**. Cada página muestra hasta 20 envíos; la búsqueda se aplica a la página visible.
- `/admin/moderacion`: administración se suscribe a la cola RTDB `contentPending`, compartida con la app. Los filtros Aprobadas, Rechazadas y Todos consultan la proyección privada `adminSubmissionIndex` en Firestore con páginas de 20. Permite búsqueda por página y filtro de categoría. Muestra el adjunto y contenido antes de aprobar; una decisión cerrada conserva su detalle y motivo. Rechazar exige un motivo. La decisión conserva el ID de envío y queda consultable por su propietario. Un error de permisos o suscripción se presenta con recuperación, sin tratarlo como una bandeja vacía.
- Portada y Galería reutilizan el recibo y `submissionId` al escribir un listing desde sus recorridos anteriores. El editor no puede eliminar una publicación pública aprobada.

## Visitante

- Catálogo por categorías: búsqueda y páginas de hasta 20 publicaciones. Los cambios de idioma conservan la identidad pública.
- Mapa: **Mi ubicación** solicita permiso únicamente al pulsar. Maneja navegador sin soporte, permiso denegado, indisponibilidad, tiempo agotado y coordenadas inválidas. Marca la posición actual y precisión aproximada; no la envía al backend. Los puntos de contenido enlazan a su detalle estable.
- Detalle de publicación: acceso a favoritos, reseña y encuesta. El enlace de reseña conserva el ID público y resuelve su categoría contra el catálogo publicado, precargando establecimiento/atractivo e isla; una referencia inexistente o inactiva bloquea el envío hasta que el visitante elija manualmente un lugar. No convierte el módulo turístico de la URL en un `tipoObjetivo` arbitrario ni sustituye silenciosamente el lugar por una isla. `/favoritos` conserva únicamente identificadores en este navegador y consulta el catálogo publicado. No promete sincronización personal entre dispositivos ni una caché móvil offline.
- `/encuesta` y la encuesta de la portada: cuatro respuestas anónimas, sin nombre, identificación ni contacto. Usan `submit_anonymous`, `surveyId:'satisfaccion-v1'`, seudónimo aleatorio de instalación y reCAPTCHA v3 `survey_submit`. Si no hay clave pública configurada se explica el estado y se deshabilita el envío. Solo el entorno de emuladores permite la verificación ficticia explícita.
- `/avisos`: alta, renovación y baja de Web Push mediante consentimiento explícito. Solicita el permiso del navegador desde un botón, utiliza el service worker existente `/sw.js` y conserva el recibo de gestión local para la baja del visitante. Una suscripción confirmada no equivale a una entrega recibida. Los destinos de clic se restringen al mismo origen y a páginas públicas.
- El pie de página permite abrir Favoritos, Encuesta y Avisos. Las nuevas utilidades públicas tienen textos ES/EN/PT; el panel administrativo conserva su idioma de operación español.

## Administración compartida

- `/admin/encuestas`: estadísticas anónimas en tiempo real desde `surveyStatistics/satisfaccion-v1`, separadas del histórico de cuestionarios anteriores. Los porcentajes usan los contadores de cada pregunta. Exportación CSV común web/móvil: `surveyId,question,value,count,percentage`, con dos decimales. No agrega datos personales a los resultados anónimos.
- `/admin/resenas`: el rechazo solicita motivo y las decisiones envían `expectedEstado`, evitando que una decisión concurrente sobrescriba otra sin detectarlo.
- `/admin/avisos`: campaña segmentada a turistas, editores o todos; destino público seleccionado. Conserva el identificador de campaña ante un resultado incierto. El historial presenta las últimas 20 campañas en tiempo real, con título, segmento, fecha, estado y totales aceptados, rechazados o simulados. Distingue aceptación del proveedor de recepción verificada en dispositivo; identifica procesamiento en curso o fallido y no ofrece reenvío automático. No muestra tokens, tickets ni detalles privados del proveedor.

## Configuración y límites de validación

- Functions: `us-central1`; el cliente usa la configuración central `frontend/src/config/firebase.js`.
- `VITE_USE_FIREBASE_EMULATORS=true` únicamente en loopback y proceso de ensayo. No incorporarlo a una build de producción.
- `VITE_RECAPTCHA_SITE_KEY`: clave pública reCAPTCHA v3 de este entorno. El servidor configura el secreto y valida acción, puntuación y hostname.
- `VITE_WEB_PUSH_PUBLIC_KEY`: clave pública VAPID del backend configurado. No almacenar el secreto VAPID en el frontend.
- Las nuevas fotos se comprimen antes de subir; cada variante debe pesar menos de 150 000 bytes. Si la preparación falla, no se sube el original como sustituto. Antes de un PUT se comprueba si el objeto de esa intención ya existe: un reintento recupera su URL sin sobrescribirlo. Un error de lectura incierto conserva el fallo y no provoca un PUT. Cada foto nueva usa una clave de recurso nueva. Este cambio no certifica el tamaño de imágenes históricas remotas.
- Regresión local de desarrollo: 79 pruebas unitarias de frontend aprobadas (incluidas 16 nuevas de contratos, contexto de reseña, campos turísticos, subida inmutable, privacidad, sesión, GPS, estadísticas y destinos push), compilación Vite correcta y detector mecánico Impeccable sin hallazgos. La revisión visual, pruebas con emuladores y mediciones se registran en la evidencia global; estos resultados unitarios no sustituyen CP-001–015 ni pruebas físicas de GPS, QR o recepción push.
- La matriz original CP-001–015 conserva el estado **Pendiente**. Los recorridos e integraciones comprobados en el entorno local se entregan como evidencia complementaria; no se presentan como aceptación formal de Android, iOS o producción.

## Compatibilidad y reversión

Los controles públicos anteriores y rutas de detalle permanecen. El contrato HTTP de encuesta anterior se conserva en servidor para consumidores antiguos; el nuevo cliente usa el contrato anónimo. Las publicaciones usan el mismo nodo de listings e IDs; no se migran IDs ni favoritos. El service worker añade eventos push conservando la navegación/cache existente.

Desplegar primero las funciones, proyección, reglas e índice acordados y después los clientes compatibles. Antes de producción, ejecutar la matriz de integración y revisar la configuración antiabuso/push. Para revertir la UI puede restaurarse la versión anterior de Hosting; conservar el backend compatible y los recibos ya generados. No borrar envíos, auditoría, proyecciones ni publicaciones como parte de una reversión de interfaz.
