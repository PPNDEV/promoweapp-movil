/**
 * Reprocesa las imágenes que ya están en Firebase Storage.
 *
 * El contenido publicado se subió antes de que el pipeline generara variantes
 * (services/uploadService.js), así que hoy cada tarjeta y cada portada descarga
 * el original: las cuatro portadas suman ~3,1 MB y la galería ~1,6 MB.
 * Por cada imagen referenciada en la RTDB este script:
 *
 *   1. la descarga por su URL pública,
 *   2. genera `detail` (WebP 1600 px, o 1920 px en portadas) y `thumbnail`
 *      (WebP 640 px) con los mismos presupuestos que el pipeline del admin,
 *   3. las sube a `cms/optimized/<nodo>/<id>/{detail,thumbnail}.webp` y
 *   4. apunta el campo de imagen y `thumbnail` a las URLs nuevas en la RTDB.
 *
 * Los objetos originales NO se borran: solo cambian los punteros de la RTDB, así
 * que basta con restaurar el respaldo de `content` para revertirlo.
 *
 * Por defecto NO escribe nada: simula y muestra el ahorro.
 *
 *   node scripts/optimize-storage-images.mjs              # simulación
 *   node scripts/optimize-storage-images.mjs --apply      # aplica los cambios
 *
 * `--apply` necesita un token OAuth con permiso de escritura en Storage y RTDB:
 *   - la variable GOOGLE_OAUTH_ACCESS_TOKEN, o
 *   - una sesión de gcloud (`gcloud auth login`), de la que se toma el token.
 *
 * Requiere `sharp`. Haz respaldo de `content` antes de usar --apply.
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import process from "node:process";
import sharp from "sharp";

const PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID || "promoweapp";
const DATABASE_URL =
  process.env.VITE_FIREBASE_DATABASE_URL ||
  `https://${PROJECT_ID}-default-rtdb.firebaseio.com`;
const BUCKET =
  process.env.VITE_FIREBASE_STORAGE_BUCKET || `${PROJECT_ID}.firebasestorage.app`;

const APPLY = process.argv.includes("--apply");
// Varias imágenes a la vez, pero sin saturar la subida ni la CPU al recodificar.
const CONCURRENCY = 4;

// Mismos presupuestos que src/services/uploadService.js.
const HERO_NODES = new Set(["heroSlides", "portada"]);
// Cuatro anchos. Sin `card`, un móvil con DPR 2 pedía la variante de 1600 px
// para una tarjeta de 360 px. Y sin `small`, un escritorio con DPR 1 —donde una
// tarjeta ocupa ~380 px— se llevaba la miniatura de 640 px: medido, 30 KB para
// dibujar 380 px, cuando la de 400 px pesa 9-16 KB.
const VARIANTS = {
  detail: { width: 1600, quality: 76 },
  heroDetail: { width: 1920, quality: 74 },
  wide: { width: 1152, quality: 74 },
  card: { width: 1024, quality: 72 },
  thumbnail: { width: 640, quality: 68 },
  small: { width: 400, quality: 70 },
};

// Campos que pueden contener una URL de imagen en los nodos de contenido.
const IMAGE_FIELDS = ["bg", "imagen", "image", "imageUrl", "url", "foto", "portada"];

function isStorageUrl(value) {
  return typeof value === "string" && value.includes("firebasestorage.googleapis.com");
}

/**
 * Recorre un nodo de la RTDB (los módulos anidan grupo → array de items) y
 * devuelve cada objeto que tenga una URL de imagen, junto con su ruta.
 */
function collectImageHolders(node, nodeKey, trail = []) {
  const found = [];
  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      found.push(...collectImageHolders(item, nodeKey, [...trail, String(index)]));
    });
    return found;
  }
  if (!node || typeof node !== "object") return found;

  const field = IMAGE_FIELDS.find((name) => isStorageUrl(node[name]));
  if (field) {
    found.push({ nodeKey, trail, field, url: node[field], item: node });
  }
  for (const [key, value] of Object.entries(node)) {
    if (value && typeof value === "object") {
      found.push(...collectImageHolders(value, nodeKey, [...trail, key]));
    }
  }
  return found;
}

/**
 * Devuelve las variantes que le faltan a una imagen. Volver a procesar una
 * variante existente la recomprimiría sobre WebP, así que solo se generan las
 * ausentes: el script se puede relanzar tras un fallo parcial, y añadir un
 * ancho nuevo no toca los que ya están.
 */
function missingVariants(holder) {
  const missing = [];
  if (!holder.url.includes("cms%2Foptimized")) missing.push("detail");
  if (!holder.item.card) missing.push("card");
  if (!holder.item.thumbnail) missing.push("thumbnail");
  // La portada es a sangre completa: nunca se muestra a 400 px, así que esa
  // variante solo sobraría en Storage.
  if (!holder.item.small && !HERO_NODES.has(holder.nodeKey)) missing.push("small");
  // La portada es a sangre completa: un móvil con DPR 2,6 necesita ~1081 px y
  // sin este escalón se llevaba la variante grande. Solo aplica a portadas.
  if (!holder.item.wide && HERO_NODES.has(holder.nodeKey)) missing.push("wide");
  return missing;
}

function getAccessToken() {
  if (process.env.GOOGLE_OAUTH_ACCESS_TOKEN) return process.env.GOOGLE_OAUTH_ACCESS_TOKEN;
  try {
    return execFileSync("gcloud", ["auth", "print-access-token"], {
      encoding: "utf8",
      shell: true,
    }).trim();
  } catch {
    throw new Error(
      "No hay credenciales. Define GOOGLE_OAUTH_ACCESS_TOKEN o inicia sesión con `gcloud auth login`.",
    );
  }
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} → ${response.status}`);
  return response.json();
}

function encodeVariant(input, spec) {
  return sharp(input)
    .resize({ width: spec.width, withoutEnlargement: true })
    .webp({ quality: spec.quality, effort: 6 })
    .toBuffer();
}

/**
 * Sube un objeto con la API JSON de Storage en una sola petición multipart, para
 * fijar de paso `cacheControl` y el token de descarga. Se usa un token de
 * descarga (igual que el SDK de cliente) en lugar de hacer el objeto público:
 * funciona aunque el bucket tenga acceso uniforme y produce el mismo tipo de URL
 * que las imágenes ya publicadas.
 */
async function uploadObject(token, objectPath, buffer) {
  const downloadToken = randomUUID();
  const boundary = `vsr${randomUUID().replace(/-/g, "")}`;
  const metadata = {
    name: objectPath,
    contentType: "image/webp",
    cacheControl: "public, max-age=2592000, immutable",
    metadata: { firebaseStorageDownloadTokens: downloadToken },
  };

  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
        `${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: image/webp\r\n\r\n`,
    ),
    buffer,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);

  const response = await fetch(
    `https://storage.googleapis.com/upload/storage/v1/b/${BUCKET}/o?uploadType=multipart`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
  if (!response.ok) {
    throw new Error(`subida ${response.status}: ${(await response.text()).slice(0, 160)}`);
  }
  return (
    `https://firebasestorage.googleapis.com/v0/b/${BUCKET}` +
    `/o/${encodeURIComponent(objectPath)}?alt=media&token=${downloadToken}`
  );
}

async function patchRtdb(token, rtdbPath, payload) {
  const response = await fetch(`${DATABASE_URL}/${rtdbPath}.json?access_token=${token}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`rtdb ${response.status}: ${(await response.text()).slice(0, 160)}`);
  }
}

function safePathPart(value, fallback) {
  return (
    String(value || fallback)
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80) || fallback
  );
}

async function processHolder(holder, token, stats) {
  const label = `${holder.nodeKey}/${holder.trail.join("/") || "-"}`;
  const wanted = missingVariants(holder);

  const response = await fetch(holder.url);
  if (!response.ok) throw new Error(`descarga ${response.status}`);
  const input = Buffer.from(await response.arrayBuffer());

  const specFor = (variant) =>
    variant === "detail" && HERO_NODES.has(holder.nodeKey)
      ? VARIANTS.heroDetail
      : VARIANTS[variant];

  const encoded = Object.fromEntries(
    await Promise.all(
      wanted.map(async (variant) => [variant, await encodeVariant(input, specFor(variant))]),
    ),
  );

  stats.originalBytes += input.length;
  stats.newBytes += Object.values(encoded).reduce((sum, buffer) => sum + buffer.length, 0);
  stats.processed += 1;

  console.log(
    `${label}\n  origen ${(input.length / 1024).toFixed(0)} KB → ` +
      wanted.map((v) => `${v} ${(encoded[v].length / 1024).toFixed(0)} KB`).join(" + "),
  );

  if (!APPLY) return;

  const contentId = safePathPart(holder.item.id || holder.trail.join("-"), "item");
  const nodePart = safePathPart(holder.nodeKey, "contenido");
  const basePath = `cms/optimized/${nodePart}/${contentId}`;

  const uploaded = Object.fromEntries(
    await Promise.all(
      wanted.map(async (variant) => [
        variant,
        await uploadObject(token, `${basePath}/${variant}.webp`, encoded[variant]),
      ]),
    ),
  );

  // `detail` es la URL que consume el campo de imagen del propio item; `card` y
  // `thumbnail` se guardan como campos propios para construir el srcset.
  const payload = {};
  if (uploaded.detail) payload[holder.field] = uploaded.detail;
  if (uploaded.card) payload.card = uploaded.card;
  if (uploaded.thumbnail) payload.thumbnail = uploaded.thumbnail;
  if (uploaded.small) payload.small = uploaded.small;
  if (uploaded.wide) payload.wide = uploaded.wide;

  await patchRtdb(token, ["content", holder.nodeKey, ...holder.trail].join("/"), payload);
}

/** Ejecuta las tareas con un límite de concurrencia. */
async function runPool(items, limit, worker) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      await worker(items[index]);
    }
  });
  await Promise.all(runners);
}

async function run() {
  const content = await fetchJson(`${DATABASE_URL}/content.json`);
  const all = Object.entries(content || {}).flatMap(([nodeKey, node]) =>
    collectImageHolders(node, nodeKey),
  );
  const holders = all.filter((holder) => missingVariants(holder).length > 0);
  const skipped = all.length - holders.length;

  console.log(
    `${all.length} imágenes referenciadas en ${Object.keys(content || {}).length} nodos.` +
      (skipped ? ` ${skipped} completas, se omiten.` : ""),
  );
  if (!holders.length) {
    console.log("No queda nada por procesar.");
    return;
  }
  if (!APPLY) console.log("Modo simulación: no se escribe nada. Usa --apply para aplicar.\n");

  const token = APPLY ? getAccessToken() : null;
  const stats = { originalBytes: 0, newBytes: 0, processed: 0, failed: 0 };

  await runPool(holders, CONCURRENCY, async (holder) => {
    try {
      await processHolder(holder, token, stats);
    } catch (error) {
      stats.failed += 1;
      console.warn(`${holder.nodeKey}/${holder.trail.join("/")}\n  ERROR: ${error.message}`);
    }
  });

  const saved = stats.originalBytes
    ? (((stats.originalBytes - stats.newBytes) / stats.originalBytes) * 100).toFixed(0)
    : "0";
  console.log(
    [
      "",
      `Procesadas: ${stats.processed}   fallidas: ${stats.failed}`,
      `Bytes de origen leídos: ${(stats.originalBytes / 1024 / 1024).toFixed(2)} MB`,
      `Variantes generadas:    ${(stats.newBytes / 1024 / 1024).toFixed(2)} MB`,
      `Diferencia: ${saved}%`,
      APPLY ? "\nCambios aplicados en Storage y RTDB." : "\nSimulación: no se modificó nada.",
    ].join("\n"),
  );
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
