# Entrega técnica: flujos compartidos de Promoweapp

3 de diciembre de 2026 · rama `codex/shared-flows-20261203` · línea base documental: APP MOVIL, ERS aprobada revisión 3.0.

## Resultado entregado

La web React/Vite y la aplicación Expo real utilizan el mismo backend Firebase para enviar publicaciones, moderarlas y consultar recibos, estados y motivos. Se probaron las cuatro decisiones cruzadas desde sus interfaces en el entorno local: web → aprobar en Expo, Expo → rechazar en web, Expo → aprobar en web y web → rechazar en Expo. Expo se ejecutó en navegador; no se presenta como una app instalada en Android o iOS.

El checkout inicial del móvil no enviaba la revisión que exigía el backend local. Esto podía rechazar la invocación antes de crear un pendiente. La implementación conserva compatibilidad para una creación nueva y exige control de revisión al editar. Cada envío tiene un recibo durable; una decisión publica y registra el resultado en una transacción, sin perder el historial al retirar la cola pendiente. La versión desplegada no pudo verificarse con la sesión disponible: el incidente de producción sigue abierto hasta contrastarla y ejecutar la aceptación productiva autorizada.

También se incorporan encuesta anónima y estadísticas comunes, reseñas moderadas, solicitud/activación de editor, avisos segmentados, favoritos conectados en web y los recorridos de caché, borradores, QR y mapa en la app. Los límites de validación de cada función están en la matriz; implementar una pantalla no acredita su aceptación física.

## Código y puesta en marcha

- [frontend/](../../frontend/): web actual reconstruida. Los comandos web de la raíz delegan a esta carpeta y Hosting sirve `frontend/dist`.
- [mobile/](../../mobile/): aplicación Expo original, versión 1.0.2, Android versionCode 3, SDK 58.
- [functions/](../../functions/): funciones comunes, región `us-central1`, runtime Node.js 22.
- [README raíz](../../README.md): instalación y entorno ficticio reproducible. Ejecutar `prepare:demo` antes de emuladores y sembrar solo un entorno de ensayo nuevo.
- [Manifiesto de entrega](release-manifest.json): commit de implementación, huellas, compilaciones, verificaciones y pendientes.

Los scripts de integración usan el proyecto `demo-promoweapp` y emuladores locales. La publicación posterior, los resultados de producción y su referencia de reversión se registran en el [PR #1](https://github.com/PPNDEV/promoweapp-movil/pull/1). Las credenciales y los respaldos productivos se guardan fuera del repositorio.

## Documentación y evidencia

| Documento | Contenido |
| --- | --- |
| [Contrato editorial](editorial-contract.md) | Causa local reproducida, funciones, recibos, estados, revisión, permisos y compatibilidad. |
| [Servicios compartidos](shared-services-contract.md) | Encuestas, reseñas, cuentas, sesión, correo, push y privacidad. |
| [Recorridos web](web-flows.md) | Rutas, formularios, permisos y configuración pública. |
| [Informe móvil](mobile-evidence.md) | Cambios, fuentes, bundles, navegación y límites nativos. |
| [Pruebas de interfaz](ui-validation.md) | Recorridos reales entre clientes, capturas y comprobaciones pendientes. |
| [Matriz de aceptación](acceptance-matrix.md) | CP-001–015, 20 RF, RNF de la línea base y RT-01–05, con responsables. |
| [Despliegue y reversión](deployment-review.md) | Preparación local, configuración por entorno, backfill controlado y plan reversible. |
| [Manuales por rol](role-manuals.md) | Recorridos de visitante, editor y administrador, y preparación de aceptación instalada. |

Regresión final: **75 pruebas backend, 79 web, 18 móviles y 8 del catálogo compartido aprobadas**. Vite, TypeScript y exportaciones JavaScript/Hermes web/Android/iOS finalizaron correctamente. La integración editorial pasó 12 comprobaciones y la integración de servicios 11; hay evidencias adicionales de reglas, proyecciones e integridad estadística. Los informes iniciales fallidos también se conservan para explicar las correcciones.

## Límites y siguientes validaciones

La matriz original conserva sus 15 casos **Pendiente**. Faltan APK/IPA instalados y pruebas físicas de GPS, QR, permisos, modo avión, cierre del proceso, batería/datos, accesibilidad y recepción push. Correo y push se ensayaron con transporte simulado; reCAPTCHA utilizó una verificación exclusiva del emulador. La revisión visual P1 restante se interrumpió cuando dejaron de estar disponibles los controles de navegador, y figura pendiente.

Se deben resolver o aceptar expresamente las desviaciones documentadas: iOS 14 de la ERS frente a iOS 16.4 mínimo del SDK actual; sesión máxima de 24 h con nueva autenticación; proyecciones Firestore desde RTDB; Firebase SDK frente a la restricción REST; Expo Push frente al registro FCM directo. Un ensayo de arranque de Functions tardó 2745 ms en crear la bandeja, por encima de 2 s; las mediciones calientes y la carga de una bandeja existente se reportan por separado. La proyección de propietario llegó a 2705 ms. No se acredita un SLA universal a partir de pruebas locales.

El Manual de Marca no estaba en la documentación encontrada. Se conservó el estilo vigente de Promowebapp. Quedan pendientes el contraste formal con ese manual y la aceptación del GAD.
