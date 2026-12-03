# Arquitectura de datos — Promoweapp

## Flujo general

```text
Web Vite / App Expo
  ├─ lectura pública ───────> RTDB content/**
  ├─ autenticación ─────────> Firebase Auth
  ├─ perfiles/operación ────> Firestore
  ├─ imágenes ──────────────> Firebase Storage
  └─ escrituras sensibles ──> Callable/HTTP Cloud Functions
```

No existe catálogo local ni fallback de autenticación. Si Firebase no publica registros, los clientes muestran un estado vacío.

## Realtime Database

```text
content/{nodeKey}/**                 contenido editorial publicado
content/listings/{tipo}/{id}         publicaciones individuales aprobadas
content/siteSettings                 estadísticas, lugar, contacto y redes
contentPending/{pendingId}           cola privada de moderación
```

Los clientes públicos solo leen `content/**`. Las escrituras directas están bloqueadas. Administradores y editores escriben mediante Functions; los envíos de editor llegan primero a `contentPending` y solo un administrador puede consultar o resolver esa cola.

## Firestore

```text
usersPublic/{uid}                    perfil, rol, estado y solicitud
usersPrivate/{uid}                   datos privados del usuario
adminAudit/{id}                      auditoría administrativa
analytics/**                         métricas agregadas
mensajes_contacto/{id}               formularios de contacto
encuestas_satisfaccion/{id}          encuestas
resenas_turisticas/{id}              reseñas moderadas
pushTokens/{id}                      tokens privados
pushCampaigns/{id}                   campañas y tickets push
```

Los clientes nunca escriben tokens, campañas, auditoría ni métricas directamente.

## Publicación

```text
Editor crea borrador
  -> adminUpsertContent(kind="listing")
  -> contentPending/{id}
  -> administrador aprueba
  -> content/listings/{tipo}/{id}
```

Una edición pendiente no sobrescribe la publicación vigente. El rechazo elimina únicamente la solicitud pendiente.

## Imágenes

```text
cms/{uid}/{node}/{id}/detail
cms/{uid}/{node}/{id}/thumbnail
```

La versión de detalle se limita a 1920 px y la miniatura a 640 px antes de subir. Reglas y Functions validan ownership, tipo, tamaño y URL de Firebase Storage.

## Autorización

- El correo no necesita estar verificado.
- `usersPublic.active` debe ser `true`.
- El rol del perfil y el Custom Claim determinan permisos.
- Los editores solo pueden modificar publicaciones de su propiedad.
- La cola completa de moderación es exclusiva de administradores.

Consulta `FIREBASE_CONFIG.md`, `MIGRATIONS.md` y `OPERATIONS.md` para configuración y operación.
