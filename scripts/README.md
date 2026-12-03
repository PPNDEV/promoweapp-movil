# Scripts operativos

No hay seeds, cuentas ni contraseñas de demostración. El contenido público debe crearse mediante el panel y Cloud Functions.

## Generación de rutas públicas

`node scripts/generate-public-pages.mjs` genera sitemap y HTML prerenderizado. En CI utiliza `scripts/fixtures/public-content.json`; el build de despliegue puede leer RTDB pública con las variables documentadas en el propio script.

## Migración de contratos

```bash
npm --prefix functions run migrate:content
```

El comando anterior es un `dry-run`: detecta IDs ausentes, campos incompatibles y URL externas sin escribir. Para cualquier ejecución con `--apply`, sigue `MIGRATIONS.md`, crea primero un respaldo y solicita autorización separada.

## Rendimiento: imágenes y tipografías

```bash
node scripts/optimize-static-images.mjs   # reescribe public/ (WebP + tamaño real)
node scripts/fetch-fonts.mjs              # descarga las woff2 y regenera src/styles/fonts.css
```

Ambos requieren `sharp` y solo tocan archivos del repositorio. `fetch-fonts.mjs` hay
que volver a ejecutarlo únicamente si cambian las familias o los pesos usados.

### Imágenes ya publicadas en Storage

```bash
node scripts/optimize-storage-images.mjs            # simulación, no escribe nada
node scripts/optimize-storage-images.mjs --apply    # reescribe Storage y RTDB
```

Convierte a WebP las imágenes que se subieron antes de que el pipeline generara
variantes y añade los campos `card` y `thumbnail` que consumen los `srcset`.
Genera tres anchos: `thumbnail` 640 px, `card` 1024 px y `detail` 1600 px
(1920 px en portadas).

`--apply` modifica producción: necesita un token OAuth con escritura en Storage y
RTDB, tomado de `GOOGLE_OAUTH_ACCESS_TOKEN` o de una sesión de `gcloud auth
login`. Haz respaldo de `content` antes y trátalo como cualquier otra migración
de `MIGRATIONS.md`.

Es relanzable: genera solo las variantes que faltan, así que un fallo parcial se
reintenta sin recomprimir lo ya hecho, y añadir un ancho nuevo no toca los que
ya existen. Los objetos originales no se borran; para revertir basta restaurar
el respaldo de `content`.

Ejecutado el 2026-07-27 sobre las 82 imágenes publicadas: 128 MB → 12 MB (−91 %),
más una segunda pasada que añadió la variante `card`. Respaldo previo en
`backups/content-pre-webp-20260727-084011.json`.

## Respaldo

`backup-production.ps1` documenta el respaldo previo a cambios operativos. Verifica siempre proyecto y destino antes de ejecutarlo.

## Validación

```bash
npm run lint
npm test
npm run test:rules
npm run test:e2e
npm run build
```

Los despliegues no forman parte de estos comandos de validación.
