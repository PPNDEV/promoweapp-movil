# Migraciones pendientes de producción

Antes de desplegar estas mejoras, crea una copia de seguridad de Firestore y
Realtime Database y prueba todo con los emuladores.

1. Elimina `cedula` de cada documento de `resenas_turisticas`. Las nuevas
   reseñas ya separan la identidad en `resenas_identidad` mediante un HMAC.
2. Elimina `ownerEmail` y `updatedByEmail` bajo `/content` y
   `/contentPending`; conserva únicamente los UID.
3. Asigna un `id` UUID a cada elemento de listas editoriales que aún no tenga
   uno. No cambies IDs existentes porque forman parte de URLs y reseñas.
4. Configura los secretos `CAPTCHA_SECRET` e `IP_HASH_SECRET`, además de
   `ALLOWED_ORIGINS`, antes del despliegue de Functions.

Estas operaciones no se ejecutan automáticamente para evitar modificar datos
reales sin una revisión y respaldo explícitos.

## Auditoría del contrato de contenido

El comando siguiente solo lee RTDB y genera un informe de IDs ausentes,
registros legacy sin `active`, campos incompatibles e imágenes externas:

```powershell
npm --prefix functions run migrate:content
```

El modo de escritura está bloqueado de forma intencional. Requiere un respaldo
JSON existente, confirmación por argumento y confirmación por variable de
entorno. Las imágenes externas solo se reportan; nunca se copian ni reemplazan
automáticamente.

La limpieza de `ownerEmail`, `updatedByEmail` y `cedula` tiene su propio
`dry-run`:

```powershell
npm --prefix functions run migrate:privacy -- --backup=backups/AAAA/rtdb.json
```

Para aplicar cualquiera de las dos migraciones se necesita además un token
OAuth temporal en `MIGRATION_ACCESS_TOKEN`, el respaldo existente y la doble
confirmación indicada por cada script. El token nunca se escribe en disco ni se
muestra en la salida.
