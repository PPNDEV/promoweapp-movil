# Verificación de interfaz web y Expo Web

Fecha: 3 de diciembre de 2026. Proyecto `demo-promoweapp`, cinco emuladores Firebase locales y región `us-central1`. Web reconstruida inicialmente en `127.0.0.1:5187` y después integrada en `localhost:5173`; aplicación Expo Web en `127.0.0.1:8082`. Cuentas y contenido ficticios. Cero escrituras de producción y cero dispositivos físicos.

La [bitácora estructurada](evidence/ui-cross-client.json) conserva los IDs de envío y destino. Los recorridos se ejecutaron mediante controles reales de la interfaz; el estado del backend también se comprobó con las pruebas de contrato. No se midieron tiempos de interacción humana con cronómetro, por lo que estos recorridos no añaden una certificación de latencia.

| Recorrido | Resultado observado | Captura |
| --- | --- | --- |
| Web: correo inexistente y contraseña equivocada | Mismo error genérico, posibilidad de reintento y sin acceso al panel. | [Error de acceso](evidence/ui/web-invalid-login.png). |
| Web editor activo sin correo verificado | Entró a Mis publicaciones y envió una creación ficticia sin foto, con confirmación. | [Envío web](evidence/ui/web-submission-confirmed.png). |
| Web → aprobación en Expo | El administrador Expo leyó el mismo pendiente y lo aprobó; el historial web cambió a aprobada. El filtro administrativo de aprobadas incluyó el envío después de corregir la lectura del índice. | [Bandeja Expo](evidence/ui/web-submission-in-mobile-inbox.png). |
| Expo → rechazo en web | El administrador web leyó el mismo pendiente. El motivo obligatorio quedó visible en el historial del editor Expo. | [Bandeja web](evidence/ui/mobile-submission-in-web-inbox.jpg), [motivo en Expo](evidence/ui/mobile-rejection-reason-from-web.jpg). |
| Expo: borrador y recarga | El texto del borrador reapareció después de recargar y continuar. Se verificó el adaptador web de almacenamiento, sin modo avión ni cierre de proceso nativo. | [Borrador recuperado](evidence/ui/mobile-draft-after-reload.jpg). |
| Expo → corrección y aprobación en web | Se corrigió el horario del rechazado y se reenvió con un recibo nuevo, conservando el destino público. El administrador web aprobó y el historial Expo mostró la aprobación. | [Aprobación del reenvío](evidence/ui/mobile-resubmission-approved-by-web.jpg). |
| Web → edición y rechazo en Expo | Una edición del aprobado mantuvo la descripción pública anterior mientras estaba pendiente. El administrador Expo rechazó con motivo; el historial web mostró el rechazo y la versión pública anterior permaneció intacta. | [Versión pública anterior](evidence/ui/public-version-during-pending-edit.jpg), [historial web](evidence/ui/web-edit-rejected-by-mobile.jpg). |
| Expo: acceso y cierre de sesión | Se corrigieron dos regresiones observadas: el cierre de sesión ahora restaura la navegación turística y el editor activo sin correo verificado entra conforme a la política común. El administrador conserva la exigencia de correo verificado. | Regresiones incluidas en las 18 pruebas móviles; capturas terminadas en `before` son antecedentes del fallo. |
| Web: favorito conectado | Guardar, abrir desde Favoritos y quitar conservaron el mismo ID del Café de ensayo. | Bitácora de interfaz. No acredita favoritos offline nativos. |
| Web: detalle → reseña | Se detectó que el formulario seleccionaba una isla por defecto. Tras corregir el resolver se observó el Café y su isla precargados. Se pulsó enviar; una lectura posterior encontró exactamente una reseña pendiente, de ese destino, calificación 5 y sin campos de identidad brutos. | [Persistencia tras envío](evidence/web-review-persistence.json), [regresión y build](evidence/web-review-context.json). La moderación posterior desde la UI no quedó verificada. |

Los cuatro recorridos editoriales de interfaz se hicieron sin foto. Las variantes con foto, reutilización del adjunto, prohibición de sobrescritura y publicación con ID estable se verificaron mediante integración real de Storage/Functions/RTDB, no mediante selección de archivo en la UI. El aprobado web se abrió en el catálogo y detalle público web. La visualización pública del aprobado en el catálogo Expo instalado queda pendiente.

## Comprobaciones que faltan

Al recuperar el control del navegador la conexión de la herramienta previa estaba cerrada. El intento de alternativa en Windows también se detuvo porque el controlador no pudo determinar la URL con suficiente confianza. Se detuvieron las acciones de interfaz; no se atribuyen resultados a pasos posteriores.

- Moderar la reseña enviada desde las dos interfaces y comprobar lista pública y promedio en ambas.
- Completar encuestas desde ambas interfaces y comparar totales, porcentajes y CSV; revisar visualmente los historiales de campaña.
- Repetir formularios, estados de error, idioma, temas, teclado y diseño adaptable en anchos finales. No se declara una revisión integral de accesibilidad.
- Ejecutar la matriz instalada en Android e iOS, incluyendo fotos, QR, GPS, offline, permisos y recepción real de avisos.
- Verificar en el entorno productivo autorizado los contratos desplegados y repetir los recorridos pertinentes. La producción no fue modificada.

La matriz y el manifiesto enlazan estas evidencias con el commit revisable. **Ningún CP móvil original cambia a Aprobado** por estas pruebas en navegador.
