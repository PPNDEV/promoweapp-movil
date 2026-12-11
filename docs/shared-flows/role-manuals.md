# Manuales breves por rol: web y Expo

Versión documental: 3 de diciembre de 2026. Esta guía corresponde a las pantallas del repositorio consolidado. La puesta en marcha de prueba está en [deployment-review.md](deployment-review.md): instalar dependencias, ejecutar `prepare:demo`, iniciar emuladores, sembrar y activar el modo demo de cada cliente.

**Estado de entrega:** los cambios no se han desplegado en producción. En el demo, correo y push usan transporte simulado; una confirmación de campaña no demuestra recepción en un teléfono o buzón. Se han exportado bundles Expo, pero no se han generado APK ni IPA. La interfaz Expo web permite revisar el flujo; las pruebas de cámara, GPS, modo avión y recepción del SO siguen pendientes en builds instalados.

## Visitante

| Tarea | Web | Aplicación Expo |
|---|---|---|
| Explorar | Abrir la portada o una categoría. Buscar, cambiar de página y abrir el detalle del lugar. | Inicio → Catálogo → categoría → detalle. Cada página contiene hasta 20 entradas. |
| Ver el mapa | Abrir el mapa y pulsar **Mi ubicación** cuando se quiera usar la posición actual; conceder o rechazar el permiso del navegador. | Abrir Mapa y conceder el permiso de ubicación cuando se solicite. Pulsar un marcador para consultar su ficha. |
| Guardar un favorito | Desde el detalle, guardar; abrir `/favoritos` para consultar o quitar la referencia con conexión. | Desde el detalle, guardar; abrir Favoritos para consultar o quitar. La lectura offline nativa debe comprobarse en un dispositivo instalado. |
| Enviar una reseña | Desde un detalle, abrir la reseña; comprobar lugar/isla, indicar valoración y opinión y enviar. Si el lugar dejó de estar disponible, elegir uno vigente antes de enviar. | Desde el detalle o el recorrido QR, abrir la reseña y comprobar su lugar antes de enviarla. |
| Responder la encuesta | Abrir `/encuesta` o el acceso de portada, responder las cuatro preguntas y enviar con conexión. | Abrir la encuesta desde la navegación o un QR válido y responder las cuatro preguntas. |
| Idioma y avisos | Cambiar ES/EN/PT desde el selector; abrir `/avisos` para activar o retirar el permiso de notificaciones en un navegador compatible. | Ajustes permite idioma y avisos; el permiso de notificación se concede desde el control correspondiente. |

Una reseña enviada queda **pendiente**. Se confirma su recepción, pero solo aparece públicamente y entra en el promedio después de la aprobación administrativa. La encuesta nueva no solicita nombre, identificación ni contacto; una segunda respuesta de la misma instalación a la misma encuesta se informa como duplicada.

El acceso web a un detalle, reseña o encuesta se realiza por navegación; el escáner de cámara está reservado a Expo. Los favoritos web corresponden al navegador actual y necesitan conexión para cargar el contenido; no se promete una lista personal sincronizada entre dispositivos ni la caché offline del móvil.

## Solicitar una cuenta de editor

En web, abrir `/registro-editor`. En Expo, ir a Ajustes → acceso a negocios → solicitud de cuenta. Completar los datos del negocio y el RUC, revisar el formulario y enviarlo.

La solicitud queda `pendiente_ruc`; la cuenta permanece inactiva/deshabilitada hasta la decisión administrativa. El éxito del formulario no inicia sesión ni permite publicar. Tras recibir la activación real, entrar desde `/login` en web o desde el acceso a negocios en Expo. Un mensaje simulado del demo no equivale a un correo de activación recibido.

## Editor activo

### Crear y enviar

1. Iniciar sesión con la cuenta activada. En web se abre **Mis publicaciones** (`/admin/publicaciones`); en Expo se accede al panel de editor y a **Crear publicación**.
2. Elegir la categoría y completar nombre, descripción y datos del servicio. Revisar ingredientes, nombre científico, ubicación u otros campos cuando correspondan al contenido.
3. Seleccionar una foto si procede. El cliente prepara su tamaño antes de cargarla. Si informa un error de preparación, corregir la imagen antes de continuar.
4. Enviar a revisión. Esperar la confirmación del servidor y comprobar que aparece **Pendiente** en el historial.

La publicación enviada no se publica directamente. Un recibo confirmado identifica su envío y destino. Ante una respuesta incierta, utilizar el reintento/confirmación del mismo envío; no crear otra propuesta para compensar un timeout.

### Consultar, corregir y editar

En el historial, filtrar pendientes, aprobadas o rechazadas y recorrer sus páginas. Una rechazada muestra el motivo: corregir el contenido y reenviarlo como una nueva versión. Para modificar una aprobada, abrir su edición; la versión pública actual permanece visible mientras se revisa la propuesta nueva.

Si se avisa de un cambio concurrente, revisar el contenido publicado y comparar antes de actualizar la base y reenviar. Un guardado no debe sobrescribir automáticamente el trabajo de otra persona. El editor gestiona sus publicaciones; la edición de secciones institucionales y la eliminación pública directa están reservadas a administración.

### Borradores y fallos de conexión

- **Web:** el formulario funciona con conexión y conserva el trabajo en memoria mientras la página sigue abierta. Ante un envío incierto, mantenerla abierta y utilizar **Reintentar y confirmar**. Cerrar o recargar la página no equivale a un guardado offline.
- **Expo:** utilizar **Guardar borrador** para conservar el trabajo local. Los borradores pertenecen a la cuenta actual y pueden enviarse cuando vuelva la conexión. Si falla un adjunto, la sesión cambia o el servidor rechaza el envío, el borrador se conserva para revisar/reintentar; no se interpreta el error como éxito.

Al probar modo avión, cierre o reapertura, usar un build instalado y registrar el resultado; la exportación web no demuestra esas condiciones nativas. No cambiar de cuenta esperando que sus borradores aparezcan en la otra.

## Administrador

La cuenta administrativa requiere perfil activo, rol coherente y correo verificado. Si se solicita verificación, completarla y comprobarla antes de acceder al panel. Una cuenta editorial activa se habilita mediante su aprobación; la exigencia adicional de correo verificado corresponde a administración.

| Tarea | Web | Expo |
|---|---|---|
| Revisar publicaciones | `/admin/moderacion`: filtrar pendientes y abrir una propuesta con su adjunto. | Inicio → Moderar publicaciones: abrir una pendiente. |
| Aprobar o rechazar | Revisar nombre, contenido, ubicación y foto. Aprobar o escribir un motivo claro y rechazar. | Revisar la misma propuesta y decidir desde sus controles. El rechazo exige motivo. |
| Consultar decisiones | Usar Aprobadas, Rechazadas o Todos y sus páginas; comprobar ID, estado y motivo. | Usar los filtros equivalentes del historial administrativo. |
| Gestionar contenido propio del portal | Abrir la sección o módulo, aplicar cambios y **Guardar y publicar**. Consultar Contenido incompleto e Historial cuando se necesite. | Contenido → módulo → crear, editar o retirar directamente según sus controles. |
| Activar editores | Abrir solicitudes, verificar datos/RUC y aprobar o rechazar con motivo. | Abrir solicitudes desde el panel y resolver la misma entrada compartida. |
| Roles y acceso | Usuarios: revisar cuenta/rol y utilizar las acciones permitidas de administración. | Usuarios: revisar cuenta/rol y confirmar la acción administrativa. |
| Moderar reseñas | `/admin/resenas`: aprobar o rechazar con motivo. | Moderación de reseñas: revisar y decidir. |
| Encuestas | `/admin/encuestas`: seleccionar el conjunto anónimo, revisar conteos y descargar CSV. | Encuestas/estadísticas: revisar el mismo conjunto y exportar desde sus controles. |
| Avisos | `/admin/avisos`: preparar título, mensaje, segmento y destino público; revisar y enviar. | Avisos: preparar los mismos campos y enviar desde el panel. |

La aprobación publica el contenido y deja un resultado consultable al dueño. El rechazo conserva el motivo y la versión pública anterior cuando se trataba de una edición. Si otra persona ya decidió o cambió el contenido, actualizar y revisar el resultado vigente antes de continuar.

Una reseña aprobada se hace pública; el motivo de una rechazada queda privado. Las estadísticas anónimas tienen sus propios totales y no mezclan el formulario antiguo con datos personales. Al borrar una respuesta mediante el panel, el servidor ajusta sus contadores; la instalación no obtiene por ello permiso para responder otra vez a la misma encuesta.

El historial de avisos presenta las últimas 20 campañas, con fecha, segmento, estado y conteos. **Simulada** corresponde al demo; **aceptada por el proveedor** no acredita recepción. Una campaña fallida o en proceso se revisa mediante su identificador; el historial no la reenvía automáticamente.

## Cerrar sesión y pedir soporte

Cerrar sesión desde el control del panel antes de utilizar otra cuenta. La renovación ordinaria del token mantiene una sesión válida hasta su límite; a las 24 horas desde la autenticación se requiere iniciar sesión nuevamente. Una suspensión o cambio de rol puede retirar el acceso antes de ese límite.

Para una incidencia conservar módulo, acción, hora, ID del envío/campaña y código de error. El soporte no necesita contraseñas, tokens, RUC ni cargas completas en capturas o mensajes. Los contratos y la matriz de aceptación detallan la evidencia pendiente: [editorial-contract.md](editorial-contract.md), [shared-services-contract.md](shared-services-contract.md) y [acceptance-matrix.md](acceptance-matrix.md).
