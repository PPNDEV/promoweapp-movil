# Revisión de despliegue coordinado

Fecha: 3 de diciembre de 2026. Este documento conserva la secuencia de despliegue y reversión. El estado de la publicación autorizada se registra en el [PR #1](https://github.com/PPNDEV/promoweapp-movil/pull/1).

La entrega canónica es el repositorio consolidado con `frontend/`, `functions/`, `mobile/`, `scripts/` y los archivos Firebase de raíz. Su manifiesto final identifica commit, hashes y exportaciones. El backend y la web que originalmente acompañaban al repositorio móvil eran anteriores; se consolidó el frontend actual y el backend Firebase compartido. Las ejecuciones deben partir de esa raíz consolidada y no mezclar carpetas de recuperaciones anteriores.

## Alcance de la transición

El objetivo es que web y móvil usen el mismo proyecto, región `us-central1`, instancia RTDB, Auth, Firestore y Storage, con recibos editoriales durables y permisos coherentes. La publicación directa sigue reservada a administración. Se preservan IDs públicos, enlaces de QR, favoritos, recibos y registros históricos; no se utiliza la eliminación de la cola como una operación de despliegue.

Contratos y fuentes de referencia:

- [Publicaciones, recibos, moderación y proyecciones](editorial-contract.md).
- [Encuesta, solicitudes, correo, sesión, avisos y HTTP](shared-services-contract.md).
- [Rutas web](web-flows.md), [cliente móvil y sus límites](mobile-evidence.md), [manuales breves por rol](role-manuals.md).
- [Matriz de aceptación](acceptance-matrix.md). Sus casos móviles pendientes no se aprueban al compilar o desplegar.

## Preparar un entorno portable de pruebas

Utilizar Node.js 22, como mínimo 22.12 para las herramientas de esta entrega, y Java 21 o posterior. Instalar las dependencias con los lockfiles del repositorio. Firebase CLI se resuelve desde la dependencia instalada o mediante `FIREBASE_TOOLS_PATH`; `JAVA_HOME` o `PATH` localizan Java. No se necesita una ruta privada de la máquina donde se reconstruyó el proyecto.

Desde la raíz consolidada:

```text
node --version
java -version
npm ci
npm --prefix functions ci
npm --prefix frontend ci
npm --prefix mobile ci
npm run prepare:demo
node scripts/start-emulators.mjs --check
```

`prepare:demo` ejecuta `scripts/prepare-shared-demo.mjs` **antes de iniciar emuladores o sembrar**. Crea, si faltan, `functions/.env.demo-promoweapp` y `functions/.secret.local`: configuración exclusiva del proyecto demo y secretos locales de ensayo, con CAPTCHA de emulación y correo/push simulados. No imprime secretos, no crea configuración productiva y preserva los archivos existentes. Si ya existían, verificar que corresponden al ensayo previsto; volver a ejecutar el comando no los reemplaza ni cambia su proveedor.

`scripts/start-emulators.mjs` comprueba Java, localiza Firebase CLI y utiliza el proyecto fijo `demo-promoweapp` con `firebase.emulators.json`. Mantenerlo activo en una terminal; cuando los cinco servicios estén listos, ejecutar el sembrado en otra terminal desde la misma raíz:

```text
npm run emulators
```

```text
npm run seed:emulators
```

El sembrado crea cuentas ficticias y **reemplaza el catálogo demo y fixtures base**. Ejecutarlo al preparar un entorno limpio, antes de los recorridos compartidos; no repetirlo durante otras pruebas ni utilizarlo para reparar una propuesta aislada. Los datos de acceso temporales permanecen en el directorio privado excluido de la entrega y no se copian a capturas o documentos. No se ejecuta un sembrado demo sobre un proyecto real.

| Servicio | Host local configurado | Puerto |
|---|---|---|
| Auth | Loopback | 22099 |
| Functions | Loopback | 22001 |
| Firestore | Loopback | 22080 |
| Realtime Database | Loopback | 22000 |
| Storage | Loopback | 22199 |

Web activa su configuración demo mediante `VITE_USE_FIREBASE_EMULATORS` exclusivamente durante el ensayo. Móvil usa `EXPO_PUBLIC_USE_FIREBASE_EMULATORS` y `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST`; al activar el modo demo fija el proyecto de pruebas. Android Emulator utiliza su puente hacia el equipo y el simulador iOS/Expo web usan loopback. Un teléfono físico necesita un acceso de pruebas autorizado y verificado; la configuración loopback del servidor no publica los emuladores en una red por sí sola.

`prepare:demo` prepara Functions; **los flags de los clientes se activan por separado**. Ejemplo PowerShell, después de iniciar los emuladores y sembrar, en dos terminales nuevas:

```powershell
$env:VITE_USE_FIREBASE_EMULATORS = 'true'
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5187 --strictPort
```

```powershell
$env:EXPO_PUBLIC_USE_FIREBASE_EMULATORS = 'true'
$env:EXPO_PUBLIC_FIREBASE_EMULATOR_HOST = '127.0.0.1'
npm --prefix mobile run web -- --port 8082
```

Son sesiones de desarrollo locales: la web queda en el puerto 5187 y la interfaz Expo web en el 8082, incluidos en los orígenes demo preparados. El comando de Expo debe ejecutarse sin forzar `CI=1` durante la iteración para que Metro incorpore los cambios. En otros shells, definir las mismas variables solo para los procesos de ensayo. Antes de compilar una entrega productiva, cerrar esas terminales o retirar los flags y verificar la configuración resuelta del bundle.

Ejecutar las comprobaciones del repositorio y conservar la evidencia generada:

```text
npm run test:web
npm run test:backend
npm run build
node scripts/verify-shared-editorial.mjs
node scripts/verify-shared-services.mjs
node scripts/verify-survey-deletion.mjs
node scripts/verify-admin-index-rules.mjs
```

Desde `mobile/` ejecutar `npm run typecheck`, `npm test` y la exportación Expo del conjunto. **Esta entrega no ha generado APK ni IPA; se han generado exportaciones JavaScript/Hermes.** La generación y distribución EAS de la versión final se documentan con sus propias credenciales, build IDs y evidencias; no se atribuyen a una exportación web.

Las corridas no deben reiniciar globalmente los emuladores mientras otros recorridos están en curso. Los scripts de integración utilizan prefijos ficticios únicos. Los informes distinguen ensayo funcional, mediciones de inicio, transporte simulado y aceptación externa.

## Configuración por entorno

Los siguientes nombres identifican configuración. Sus valores se gestionan fuera del código público y de estos documentos cuando son privados.

| Ámbito | Nombres | Revisión necesaria |
|---|---|---|
| Firebase de cliente | `VITE_FIREBASE_*`, `EXPO_PUBLIC_FIREBASE_*` | Proyecto, dominio, instancia RTDB y bucket deben corresponder al mismo entorno. La configuración pública del SDK no sustituye reglas ni autorización. |
| Emuladores | `VITE_USE_FIREBASE_EMULATORS`, `EXPO_PUBLIC_USE_FIREBASE_EMULATORS`, `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST` | Activación explícita solo para demo. Comprobar que no se incorporaron hosts/flags demo a una build productiva. |
| URLs y origen móvil | `EXPO_PUBLIC_WEB_ORIGIN`, `EXPO_PUBLIC_CONTACT_API_URL`, `EXPO_PUBLIC_SURVEY_API_URL`, `EXPO_PUBLIC_REVIEWS_API_URL`, variables de visitas disponibles | Conservar Hosting `/api/*` o endpoints aprobados del mismo entorno. Revisar región, origen permitido y errores de red. |
| Formularios anteriores | `CAPTCHA_PROVIDER`, `CAPTCHA_SECRET` | Proveedor y clave de servidor para los contratos conservados. No reemplazar silenciosamente un CAPTCHA por una simulación. |
| Encuesta anónima | `SURVEY_CAPTCHA_PROVIDER`, `SURVEY_CAPTCHA_SECRET`, `SURVEY_CAPTCHA_HOSTNAMES`, `VITE_RECAPTCHA_SITE_KEY`, `EXPO_PUBLIC_RECAPTCHA_SITE_KEY` | reCAPTCHA v3 real, acción `survey_submit`, hostname y puntuación ≥0,5. Las claves públicas y los secretos son configuraciones distintas. |
| Deduplicación y gestión | `IP_HASH_SECRET` | Clave de servidor para HMAC y pruebas de gestión. Su rotación necesita plan de compatibilidad de reservas/instalaciones y suscripciones; no cambiarla incidentalmente durante este corte. |
| Correo | `MAIL_API_KEY`, `MAIL_FROM`, `EDITOR_NOTIFICATION_RECIPIENTS` | Secreto de Resend, remitente y destinatarios privados autorizados. Probar aceptación y recepción sin volcar cuerpos/destinos a logs. |
| Web Push | `WEB_PUSH_PRIVATE_KEY`, `WEB_PUSH_PUBLIC_KEY`, `WEB_PUSH_SUBJECT`, `VITE_WEB_PUSH_PUBLIC_KEY` | Par VAPID coherente, secreto solo servidor y clave pública compatible en navegador; service worker por HTTPS. |
| Push nativo | `EXPO_PUBLIC_EAS_PROJECT_ID` y configuración de distribución | Credenciales de prueba y build instalado; verificar asociación con el proyecto Expo y transporte nativo. |
| Endurecimiento | `ALLOWED_ORIGINS`, `ENFORCE_PUSH_CONSENT`, `ENFORCE_APP_CHECK` | Revisar clientes y mecanismos que consumen cada control antes de activarlo. El consentimiento legacy requiere inventario y actualización; una variable no acredita permisos históricos. |
| Herramientas | `JAVA_HOME`, `FIREBASE_TOOLS_PATH` | Rutas de herramientas del operador, sin depender de un perfil personal concreto. |

Los secretos `CAPTCHA_SECRET`, `SURVEY_CAPTCHA_SECRET`, `IP_HASH_SECRET`, `MAIL_API_KEY` y `WEB_PUSH_PRIVATE_KEY` se suministran a Functions mediante la configuración/secreto de servidor correspondiente. Nunca se introducen en variables `VITE_*` o `EXPO_PUBLIC_*`. Confirmar la existencia y vinculación de los secretos antes de desplegar las funciones que los requieren; no crear valores ficticios para superar un despliegue.

## Secuencia propuesta para producción

Cada paso productivo permanece pendiente de la revisión y autorización del conjunto concreto. El flag de confirmación del script es una protección contra errores de destino; **no sustituye una autorización**.

### 1. Identificar versión y respaldo

Registrar proyecto/site Firebase, región, instancia RTDB efectiva, bucket, reglas/índices vigentes, versión web y builds móviles presentes. Conservar una referencia verificable de la versión anterior. Identificar por separado la versión que habría causado el incidente: las incompatibilidades locales demostradas no prueban por sí solas el fallo remoto.

Preparar respaldos verificables de RTDB, Firestore y recursos Storage afectados, incluidos recibos, propietarios y auditoría; conservar configuración e índices. La salida de un dry-run no reemplaza un respaldo de datos. Acordar un intervalo de corte para impedir que cambios de roles o moderaciones de versiones antiguas compitan con la transición.

### 2. Desplegar primero backend y proyecciones aditivas

Después de revisar y autorizar el código, desplegar Functions y los triggers que producen `accessByUid`, `editorSubmissions` y `adminSubmissionIndex`, manteniendo la compatibilidad HTTP y los nombres de funciones. Confirmar secretos y permisos de servicio. Verificar que la nueva moderación atómica es la utilizada por los paneles del corte.

No ejecutar sobre la misma cola una función antigua de moderación partida y la versión nueva como si fueran equivalentes. Las ediciones antiguas sin revisión capturada se tratan mediante reenvío controlado sobre la versión vigente; no se inventa su base ni se borran sus propuestas.

### 3. Dry-run y respaldo del backfill

`scripts/backfill-shared-projections.mjs` es dry-run por defecto y cuenta perfiles y recibos canónicos sin modificar proyecciones. Confirmar expresamente el proyecto al usarlo. Antes de aplicar, revisar conteos, fallos y los respaldos del punto de corte.

Ejemplo ejecutable únicamente en emuladores locales:

```text
node scripts/backfill-shared-projections.mjs --project=demo-promoweapp --report=docs/shared-flows/evidence/projection-preview-demo.json
```

La inspección productiva utiliza explícitamente el proyecto real, permisos de operador y un informe privado revisable. No incluye `--apply` durante el dry-run. El operador comprueba Auth y perfiles existentes, administradores verificados, estado/revocación, instancias y volumen de recibos; un conteo correcto no demuestra por sí solo acceso correcto.

### 4. Aplicación autorizada y validación

En demo se verificó:

```text
node scripts/backfill-shared-projections.mjs --project=demo-promoweapp --apply --report=docs/shared-flows/evidence/projection-backfill-demo.json
```

La aplicación real requiere además la confirmación explícita de proyecto exigida por el script y una autorización independiente. El backfill actualiza espejos y vistas desde los perfiles/recibos canónicos; no cambia IDs, publica propuestas ni vacía colas. Conservar su informe y revisar todo fallo antes de activar restricciones dependientes de esos datos.

Validar: administrador activo/verificado con claim renovado puede leer pendientes; editor activo lee solo sus envíos; inactivo, visitante y dueño ajeno quedan excluidos; las vistas administrativas cerradas contienen los mismos IDs y decisiones; una proyección antigua no resucita permisos revocados. Una proyección ausente debe impedir acceso, no provocar una ampliación temporal de reglas.

### 5. Reglas e índices estrictos

Desplegar las reglas e índices revisados después de verificar el backfill y esperar los índices necesarios antes de abrir los nuevos filtros. Deben conservarse:

- `accessByUid` protegido y coherencia de perfil/claim/sesión para la bandeja RTDB.
- Recibos canónicos, auditoría y reservas de deduplicación sin acceso directo de clientes.
- Proyección de dueño limitada a propietario activo/administración; `adminSubmissionIndex` solo administrativo y sin escritura de cliente.
- Reseñas públicas únicamente aprobadas; motivos privados de moderación.
- Estadísticas anónimas administrativas y modificaciones que mantengan su integridad mediante servidor.
- Medios editoriales creados sobre un objeto ausente; actualización/borrado reservados a administración. Reintentos reutilizan la URL sin sobrescribir.
- Índice Firestore de estado/fecha para historial paginado y RTDB `createdAt` para la cola.

Repetir las denegaciones con tokens de roles reales del entorno de prueba autorizado. No dar por probadas reglas a partir de una lectura con Admin SDK que las omite.

### 6. Publicar clientes compatibles y realizar aceptación

Compilar la web con la configuración real revisada y publicar Hosting solo con autorización de esa build. Comprobar el service worker y las reescrituras `/api/*` efectivas. Construir y distribuir Android/iOS desde `mobile/`, registrando IDs, firma, versión de runtime, configuración y canal.

`npm run build:hosting` compila el portal y exporta Expo Web en `frontend/dist/app`. La web y la app toman la configuración pública de producción de `config/promoweapp-public.json`. Las variables de los archivos `.env.example` permiten ajustes por entorno. El comando comprueba el proyecto `promoweapp`, fija los flags de emulador a `false` y monta Expo en `/app/`. El hook de Hosting comprueba que los dos puntos de entrada y sus scripts existen. En `/app/`, Expo Web abre la encuesta, el contacto, el registro de editores y los avisos en el portal para reutilizar sus formularios y protección antiabuso. El export de Hosting solo incluye archivos web.

Si todavía falta el proveedor de correo, configura `DISABLE_EDITOR_MAIL=true` en el entorno de Functions y conserva las notificaciones administrativas internas y la cola de activación. Para habilitar la entrega configura `MAIL_API_KEY`, `MAIL_FROM` y, si aplica, los destinatarios administrativos. Retira ese flag y despliega `deliverEditorNotification`. Los eventos de documentos anteriores no vuelven a emitirse automáticamente. Revisa los registros en cola y su ventana de idempotencia antes de reintentar.

Ejecutar las cuatro combinaciones editoriales reales: cada cliente origina, cada panel aprueba y rechaza, con y sin foto, edición de aprobado y reenvío. Capturar IDs, recibos, cola, resultado, versión pública y tiempos. Verificar fuera del flujo editorial las reseñas compartidas, encuestas/estadísticas/exportaciones, solicitudes de cuenta y campañas segmentadas. Mantener separados: carga de bandeja, invocación inicial de Functions, publicación pública y proyección del historial.

La evidencia local conserva una carga inicial de bandeja de 7/9 ms, publicación de 57/59 ms en una corrida sin recarga y un envío inicial de 2745 ms tras recarga. Esos indicadores no se sustituyen entre sí ni acreditan el comportamiento de una red móvil real.

## Reversión compatible

Conservar la versión anterior revisada de Hosting y un artefacto móvil compatible para el canal de distribución. Ante un fallo de interfaz, revertir a una versión compatible manteniendo el backend aditivo y los recibos ya emitidos. No eliminar `contentPending`, recibos, proyecciones, campañas, reservas o auditoría para restaurar una UI.

Una reversión de Functions requiere código compatible con los datos y clientes que sigan activos. Reintroducir una función que elimina resultados, publica mediante dos operaciones o desconoce el recibo durable no es una reversión segura. Restaurar datos desde respaldo exige un procedimiento revisado, exclusión de escrituras y comprobación conjunta de contenido, recibos, propietarios, versiones y espejos. El historial editorial acotado no sustituye ese respaldo.

La configuración de acceso tiene versión monotónica: no se fuerza una proyección antigua para devolver permisos. Las correcciones legítimas de acceso se realizan desde perfiles/Auth actuales y se proyectan de nuevo. Un correo incierto conserva `messageId`; fuera de su ventana de 23 h requiere revisión del proveedor antes de reprocesar. Una campaña push incierta conserva su ID y se consulta sin reenviarla desde el historial.

La reversión de una app distribuida se gestiona mediante el canal y las políticas de la plataforma, con build compatible identificado. No se presupone un mecanismo OTA configurado por haber exportado JavaScript con Expo.

## Condiciones que siguen pendientes

| Condición | Evidencia necesaria / responsable |
|---|---|
| Producción | Revisión del conjunto y autorización del despliegue; operador con acceso legítimo y respaldos verificados. |
| Incidente remoto | Versión desplegada, build afectado y trazas correlacionadas para confirmar la causa real, además de la incompatibilidad local demostrada. |
| Android/iOS físicos | Equipo móvil/QA: builds instalados, dos plataformas, GPS exterior, cámara/QR físico, modo avión, cierre/reapertura, reconexión, batería y datos. |
| Compatibilidad iOS | La ERS pide iOS 14+; Expo SDK 58 y la dependencia nativa resuelta requieren iOS 16.4+. Resolver o aprobar esa desviación. Cambiar un número de deployment target no acredita iOS 14. |
| Sesión | Acordar la interpretación de renovación de la ERS: Firebase renueva ID tokens ordinarios, pero la política implementada exige nuevo login a las 24 h desde `auth_time`. |
| Correo | Proveedor/remitente reales y recepción de activación en ≤5 min. El emulador usa transporte simulado. |
| Push | Credenciales Expo/FCM/APNs y VAPID; navegadores compatibles y recepción en foreground/background/cerrada, con mediciones ≤5/10 s. Aceptar equivalencia del transporte Expo frente al registro FCM directo descrito. |
| CAPTCHA | Claves reales por entorno, hostname/acción/score y antiabuso del formulario anónimo. El desafío demo no acredita un score real. |
| QR y traspaso | GAD/equipo: ≥5 puntos QR físicos, capacitación, distribución, soporte y documentación de los tres roles con capturas de la versión final. |
| Cierre formal | Director/GAD: contraste con ERS/Manual de Marca y aceptación documentada de resultados y desviaciones. Los 15 CP conservan su estado integral pendiente hasta esa ejecución. |

La definición y los resultados detallados están en [acceptance-matrix.md](acceptance-matrix.md). No se produce una firma de aceptación ni se cambia una matriz original como efecto de este plan.

Referencias operativas: [configuración y secretos de Functions](https://firebase.google.com/docs/functions/config-env), [Firebase CLI](https://firebase.google.com/docs/cli), [configuración de Hosting y reescrituras](https://firebase.google.com/docs/hosting/full-config), [sesiones de Firebase Auth](https://firebase.google.com/docs/auth/admin/manage-sessions). Los comandos se ejecutan contra el proyecto y la versión revisados, siguiendo el orden anterior y la autorización de la acción correspondiente.
