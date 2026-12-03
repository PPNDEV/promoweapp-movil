# Configuración Firebase — Promoweapp

## Variables del frontend Vite

Copia `.env.example` como `.env` y configura:

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_DATABASE_URL=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
```

El archivo `.env` está ignorado por Git. Las aplicaciones Expo usan las variables equivalentes con prefijo `EXPO_PUBLIC_`.

## Fuentes de datos

Realtime Database contiene únicamente contenido turístico publicado y su cola privada:

```text
content/{nodeKey}/**
content/listings/{tipo}/{id}
content/siteSettings/{stats,place,contact,social}
contentPending/{pendingId}
```

- `content/**` tiene lectura pública y escritura directa bloqueada.
- `contentPending/**` solo puede leerlo un administrador.
- Toda escritura pasa por Cloud Functions.
- Registros legacy sin `active` siguen visibles; `active: false` o `activo: false` siempre se ocultan.

Firestore conserva perfiles, datos privados y operación administrativa:

```text
usersPublic/{uid}
usersPrivate/{uid}
adminAudit/{id}
pushTokens/{id}
pushCampaigns/{id}
mensajes_contacto/{id}
encuestas_satisfaccion/{id}
resenas_turisticas/{id}
```

Los tokens y campañas push no admiten acceso directo desde el cliente.

## Autenticación

Habilita Email/Password en Firebase Authentication. No existe fallback local y no se exige `emailVerified`; la autorización depende de:

1. `usersPublic/{uid}.active === true`.
2. Rol `administrador` o `editor` para editar.
3. Custom Claim `role` sincronizado por Functions.

No guardes contraseñas ni cuentas predeterminadas en el repositorio.

## Storage

Las nuevas imágenes deben almacenarse en:

```text
cms/{uid}/{node}/{id}/detail
cms/{uid}/{node}/{id}/thumbnail
```

Las reglas validan autenticación, ownership, tipo MIME y tamaño. El backend rechaza nuevas URL externas; las encontradas por la migración se reportan para reemplazo manual.

## Functions y secretos

Los endpoints públicos pueden usar `CAPTCHA_SECRET`, `CAPTCHA_PROVIDER`, `ALLOWED_ORIGINS` e `IP_HASH_SECRET`. Configura secretos mediante Secret Manager; nunca los escribas en `.env` del frontend.

## Pruebas y despliegue

Los emuladores definidos en `firebase.json` permiten validar Auth, Firestore, RTDB y Functions sin tocar producción. Antes de desplegar consulta `OPERATIONS.md`; la migración `--apply` requiere respaldo y autorización independiente.
