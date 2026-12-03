# Inicio rápido — Promoweapp

La web oficial usa React + Vite y Firebase. No existe autenticación local, cuentas de demostración ni contenido turístico de respaldo.

## Desarrollo local

1. Copia `.env.example` como `.env`.
2. Completa las variables `VITE_FIREBASE_*` con la aplicación web de Firebase.
3. Instala dependencias con `npm install` y `npm --prefix functions install`.
4. Inicia la web con `npm run dev`.

El portal público lee exclusivamente `content/**` de Realtime Database. Si Firebase está vacío, la interfaz muestra estados vacíos; nunca crea tarjetas, cifras o fotografías ficticias.

## Acceso administrativo

El usuario debe existir en Firebase Authentication y tener un documento activo en `usersPublic/{uid}` con uno de estos roles:

- `administrador`: configuración, usuarios, moderación y contenido.
- `editor`: crea publicaciones propias que pasan a moderación.
- `visualizador`: consulta el estado de su solicitud, sin permisos de edición.

No se exige correo verificado. El acceso de edición requiere perfil activo, rol aprobado y Custom Claim coherente.

## Validación local

```bash
npm run lint
npm test
npm run test:rules
npm run test:e2e
npm run build
```

Los E2E usan un proyecto Firebase `demo-*` aislado y no escriben en producción.

## Operación

- La migración de contenido funciona en modo diagnóstico por defecto: `npm --prefix functions run migrate:content`.
- No uses `--apply` sin respaldo y autorización explícita.
- Consulta `MIGRATIONS.md` y `OPERATIONS.md` antes de desplegar.
- Orden recomendado: respaldo, Functions, reglas, migración autorizada, Hosting y finalmente development build EAS.
