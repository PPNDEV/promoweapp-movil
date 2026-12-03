import imageCompression from "browser-image-compression";
import { getDownloadURL, ref as storageRef, uploadBytes } from "firebase/storage";
import { loadAuth } from "./authLazy";
import { storage } from "./firebaseStorage";

// Todas las variantes se reescriben a WebP: los editores suben PNG desde el
// móvil y un PNG fotográfico pesa 5-8x lo que el WebP equivalente. Con el
// presupuesto anterior (0,9 MB) las portadas salían a ~800 KB cada una.
const WEBP = "image/webp";

const DETAIL_OPTIONS = {
  maxSizeMB: 0.22,
  maxWidthOrHeight: 1600,
  useWebWorker: true,
  initialQuality: 0.78,
  alwaysKeepResolution: false,
  fileType: WEBP,
};

// Las portadas se muestran a pantalla completa, así que necesitan más ancho,
// pero con WebP siguen cabiendo en una fracción del presupuesto anterior.
const HERO_OPTIONS = {
  maxSizeMB: 0.3,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
  initialQuality: 0.76,
  alwaysKeepResolution: false,
  fileType: WEBP,
};

// Escalón intermedio del srcset. Sin él, un móvil con DPR 2,6 que necesita
// ~940 px para una tarjeta se salta la miniatura de 640 px y se lleva la
// variante de 1600 px. scripts/optimize-storage-images.mjs genera esta misma
// anchura, así que el contenido subido desde el panel y el reprocesado por el
// script comparten los mismos escalones.
const CARD_OPTIONS = {
  maxSizeMB: 0.12,
  maxWidthOrHeight: 1024,
  useWebWorker: true,
  initialQuality: 0.72,
  alwaysKeepResolution: false,
  fileType: WEBP,
};

// Escalón para portadas en móviles con DPR >= 2,6, que necesitan ~1081 px.
const WIDE_OPTIONS = {
  maxSizeMB: 0.18,
  maxWidthOrHeight: 1152,
  useWebWorker: true,
  initialQuality: 0.74,
  alwaysKeepResolution: false,
  fileType: WEBP,
};

// Escalón para escritorio con DPR 1, donde una tarjeta ocupa ~380 px.
const SMALL_OPTIONS = {
  maxSizeMB: 0.03,
  maxWidthOrHeight: 400,
  useWebWorker: true,
  initialQuality: 0.7,
  alwaysKeepResolution: false,
  fileType: WEBP,
};

// Se usa en tarjetas y rejillas, que nunca pasan de ~420 px de ancho renderizado.
const THUMBNAIL_OPTIONS = {
  maxSizeMB: 0.06,
  maxWidthOrHeight: 640,
  useWebWorker: true,
  initialQuality: 0.7,
  alwaysKeepResolution: false,
  fileType: WEBP,
};

const HERO_NODES = new Set(["heroSlides", "portada"]);

/**
 * Anchos mínimos del original (ver PERFORMANCE_GUIDE.md, regla 4). Ni
 * browser-image-compression ni sharp amplían una imagen (`withoutEnlargement`),
 * así que una foto pequeña se queda pequeña y luego se estira: la portada llegó
 * a producción con un original de 279x209 mostrado a pantalla completa. Validar
 * aquí es el único punto que lo evita, porque el pipeline posterior ya no puede
 * recuperar píxeles que no existen.
 */
const MIN_SOURCE_WIDTH = { hero: 1600, content: 800 };

function detailOptionsFor(node) {
  return HERO_NODES.has(node) ? HERO_OPTIONS : DETAIL_OPTIONS;
}

function minWidthFor(node) {
  return HERO_NODES.has(node) ? MIN_SOURCE_WIDTH.hero : MIN_SOURCE_WIDTH.content;
}

async function readImageSize(file) {
  // createImageBitmap decodifica sin montar nada en el DOM; el <img> es el
  // respaldo para navegadores que no lo exponen (Safari antiguo).
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      const size = { width: bitmap.width, height: bitmap.height };
      bitmap.close?.();
      return size;
    } catch {
      // Formato no decodificable por esta vía: se intenta con <img>.
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => reject(new Error("No se pudo leer la imagen."));
      image.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function assertLargeEnough(file, node) {
  const minWidth = minWidthFor(node);
  let size;
  try {
    size = await readImageSize(file);
  } catch {
    // Si el navegador no puede medirla, no se bloquea la publicación.
    return;
  }

  if (size.width >= minWidth) return;

  throw new Error(
    `La imagen mide ${size.width}x${size.height} px y se mostrará ` +
      `${HERO_NODES.has(node) ? "a pantalla completa" : "en tarjetas grandes"}, ` +
      `así que se vería borrosa. Sube una de al menos ${minWidth} px de ancho.`,
  );
}

function safePathPart(value, fallback) {
  return String(value || fallback)
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || fallback;
}

async function compress(file, options) {
  try {
    return await imageCompression(file, options);
  } catch (error) {
    console.warn("No se pudo comprimir una variante; se usará el archivo original.", error);
    return file;
  }
}

async function uploadVariant(file, ownerUid, node, contentId, variant) {
  const imageRef = storageRef(
    storage,
    `cms/${ownerUid}/${node}/${contentId}/${variant}`,
  );
  await uploadBytes(imageRef, file, {
    contentType: file.type || "image/jpeg",
    // Storage sirve `max-age=3600` por defecto, así que los visitantes
    // recurrentes vuelven a descargar todas las fotos cada hora. Cada subida
    // genera un token de descarga nuevo (la URL cambia), por lo que reemplazar
    // una imagen sigue invalidando la caché al instante.
    cacheControl: "public, max-age=2592000, immutable",
    customMetadata: { node, contentId, variant, ownerUid },
  });
  return getDownloadURL(imageRef);
}

export async function uploadContentImageVariants(file, node, contentId) {
  if (!file) throw new Error("No se ha proporcionado ningún archivo para subir.");
  if (!String(file.type || "").startsWith("image/")) {
    throw new Error("El archivo seleccionado no es una imagen válida.");
  }
  const { auth } = await loadAuth();
  const ownerUid = auth.currentUser?.uid;
  if (!ownerUid) throw new Error("Debes iniciar sesión para subir imágenes.");

  await assertLargeEnough(file, node);

  const safeNode = safePathPart(node, "contenido");
  const safeContentId = safePathPart(contentId, "item");
  // La portada es a sangre completa: la variante de 400 px no le sirve.
  const wantsSmall = !HERO_NODES.has(node);
  const [detailFile, cardFile, thumbnailFile, smallFile, wideFile] = await Promise.all([
    compress(file, detailOptionsFor(node)),
    compress(file, CARD_OPTIONS),
    compress(file, THUMBNAIL_OPTIONS),
    wantsSmall ? compress(file, SMALL_OPTIONS) : null,
    wantsSmall ? null : compress(file, WIDE_OPTIONS),
  ]);
  const [image, card, thumbnail, small, wide] = await Promise.all([
    uploadVariant(detailFile, ownerUid, safeNode, safeContentId, "detail"),
    uploadVariant(cardFile, ownerUid, safeNode, safeContentId, "card"),
    uploadVariant(thumbnailFile, ownerUid, safeNode, safeContentId, "thumbnail"),
    smallFile
      ? uploadVariant(smallFile, ownerUid, safeNode, safeContentId, "small")
      : "",
    wideFile ? uploadVariant(wideFile, ownerUid, safeNode, safeContentId, "wide") : "",
  ]);
  return { image, card, thumbnail, small, wide };
}

// Compatibilidad con pantallas existentes que todavía esperan una sola URL.
export async function uploadContentImage(file, node, contentId) {
  const variants = await uploadContentImageVariants(file, node, contentId);
  return variants.image;
}

export function slugifyContentId(value) {
  return String(value || "contenido")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 42);
}

export function createContentId(prefix, title) {
  const suffix =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${slugifyContentId(title)}-${suffix}`;
}
