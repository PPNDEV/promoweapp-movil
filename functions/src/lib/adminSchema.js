const { HttpsError } = require("firebase-functions/v2/https");

const COMMON_FIELDS = [
  "nombre",
  "titulo",
  "title",
  "descripcion",
  "description",
  "imagen",
  "thumbnail",
  "lat",
  "lng",
  "isla",
  "ubicacion",
  "contacto",
  "active",
  "activo",
  "translations",
];

const NODE_FIELDS = {
  actividades: [...COMMON_FIELDS, "tipo", "categoria", "icono", "horario"],
  actividadesEditorial: [
    "eyebrow",
    "title",
    "subtitle",
    "intro",
    "quote",
    "quoteAuthor",
    "heroImage",
    "thumbnail",
    "ctaLabel",
    "ctaTo",
    "active",
    "translations",
  ],
  gastronomia: [
    ...COMMON_FIELDS,
    "platoTipico",
    "ingredientes",
    "categoria",
    "horario",
    "precio",
  ],
  hospedajes: [
    ...COMMON_FIELDS,
    "servicios",
    "categoria",
    "precio",
    "mapsUrl",
    "horario",
  ],
  eventos: [
    ...COMMON_FIELDS,
    "tipo",
    "subtipo",
    "lugar",
    "fecha",
    "hora",
    "organizador",
  ],
  floraFauna: [...COMMON_FIELDS, "tipo", "zona", "estado", "especies", "nombreCientifico"],
  galeria: [
    "titulo",
    "tipo",
    "url",
    "thumbnail",
    "descripcion",
    "isla",
    "active",
    "activo",
    "translations",
  ],
  heroSlides: [
    "tag",
    "title",
    "sub",
    "cta",
    "ctaTo",
    "bg",
    "thumbnail",
    "order",
    "active",
    "activo",
    "translations",
  ],
  cooperativas: [
    ...COMMON_FIELDS,
    "cooperativa",
    "ruta",
    "frecuencia",
    "puntoSalida",
    "puntoLlegada",
    "procedencia",
  ],
  transporte: [
    ...COMMON_FIELDS,
    "cooperativa",
    "ruta",
    "frecuencia",
    "puntoSalida",
    "puntoLlegada",
    "procedencia",
  ],
  destinos: [...COMMON_FIELDS, "categoria", "icono", "horario"],
  blog: [
    ...COMMON_FIELDS,
    "resumen",
    "autor",
    "fecha",
    "slug",
    "categoria",
  ],
  comoLlegar: [
    ...COMMON_FIELDS,
    "ruta",
    "consejos",
    "costoTicket",
    "tiempoTraslado",
  ],
  paquetes: [
    ...COMMON_FIELDS,
    "operadora",
    "duracion",
    "precio",
    "incluye",
  ],
  portada: [
    ...COMMON_FIELDS,
    "tag",
    "title",
    "sub",
    "bg",
    "order",
  ],
};

const REQUIRED_FIELDS = {
  actividades: ["nombre"],
  gastronomia: ["nombre"],
  hospedajes: ["nombre"],
  eventos: ["nombre"],
  floraFauna: ["nombre"],
  galeria: ["url"],
  heroSlides: ["bg"],
  cooperativas: ["nombre"],
  transporte: ["nombre"],
  destinos: ["nombre"],
  blog: ["titulo"],
  comoLlegar: ["titulo"],
  paquetes: ["nombre"],
  portada: ["imagen"],
};

const IMAGE_FIELDS = new Set([
  "imagen",
  "thumbnail",
  "url",
  "bg",
  "heroImage",
]);
const NUMBER_FIELDS = new Set(["lat", "lng", "order", "precio"]);
const BOOLEAN_FIELDS = new Set(["active", "activo"]);
const ARRAY_FIELDS = new Set(["servicios", "especies", "consejos", "incluye"]);
const CONTACT_FIELDS = new Set([
  "telefono",
  "email",
  "whatsapp",
  "sitioWeb",
  "instagram",
  "facebook",
  "direccion",
]);
const TRANSLATION_FIELDS = new Set([
  "nombre",
  "titulo",
  "title",
  "descripcion",
  "description",
  "resumen",
  "subtitulo",
  "ubicacion",
  "isla",
  "platoTipico",
  "ingredientes",
  "nombreCientifico",
  "lugar",
  "servicios",
  "tag",
  "sub",
  "cta",
]);

function sanitizeString(value, maxLength = 1000) {
  return String(value == null ? "" : value)
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maxLength);
}

function sanitizeNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function sanitizeLodgingPrice(value, previous) {
  if (previous !== undefined && value === previous) return value;
  if (value === "" || value === null || value === undefined) return null;
  const decimal = typeof value === "number" || (typeof value === "string" && /^\d+(?:\.\d{1,2})?$/.test(value.trim()));
  const amount = Number(value);
  if (!decimal || !Number.isFinite(amount) || amount < 0 || amount > Number.MAX_SAFE_INTEGER / 100
    || Math.abs(amount * 100 - Math.round(amount * 100)) >= 0.000001) {
    throw new HttpsError("invalid-argument", "El precio del hospedaje debe ser no negativo, en USD y con hasta dos decimales.");
  }
  return amount;
}

function sanitizeGoogleMapsUrl(value, previous) {
  if (previous !== undefined && value === previous) return value;
  if (value === "" || value === null || value === undefined) return "";
  if (typeof value !== "string" || value.length > 2048 || /[\u0000-\u001f\u007f]/.test(value)) {
    throw new HttpsError("invalid-argument", "El enlace de Google Maps es inválido.");
  }
  try {
    const url = new URL(value.trim());
    const host = url.hostname.toLowerCase();
    const allowed = host === "maps.google.com"
      || (host === "maps.app.goo.gl" && url.pathname.length > 1)
      || (host === "goo.gl" && /^\/maps(?:\/|$)/.test(url.pathname))
      || (["google.com", "www.google.com", "google.com.ec", "www.google.com.ec"].includes(host) && /^\/maps(?:\/|$)/.test(url.pathname));
    if (url.protocol !== "https:" || url.username || url.password || url.port || !allowed) throw new Error("Invalid Maps URL");
    return url.href;
  } catch {
    throw new HttpsError("invalid-argument", "Usa un enlace HTTPS de Google Maps o deja el campo vacío.");
  }
}

function isFirebaseStorageUrl(value) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    const projectId = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT || "";
    if (process.env.FUNCTIONS_EMULATOR === "true" && projectId.startsWith("demo-")) {
      const match = parsed.pathname.match(/^\/v0\/b\/([^/]+)\/o\/.+$/);
      const bucket = match ? decodeURIComponent(match[1]) : "";
      const storagePort = new URL(`http://${process.env.FIREBASE_STORAGE_EMULATOR_HOST || "127.0.0.1:9199"}`).port;
      if (parsed.protocol === "http:" && parsed.port === storagePort
        && ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname)
        && !parsed.username && !parsed.password
        && [`${projectId}.appspot.com`, `${projectId}.firebasestorage.app`].includes(bucket)) {
        return true;
      }
    }
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "firebasestorage.googleapis.com" ||
        parsed.hostname === "storage.googleapis.com" ||
        parsed.hostname.endsWith(".firebasestorage.app"))
    );
  } catch {
    return false;
  }
}

function sanitizeImageUrl(value, fieldName) {
  const cleaned = sanitizeString(value, 2048);
  if (cleaned && !isFirebaseStorageUrl(cleaned)) {
    throw new HttpsError(
      "invalid-argument",
      `El campo ${fieldName} debe usar una imagen de Firebase Storage.`,
    );
  }
  return cleaned;
}

function sanitizeCoordinates(field, value) {
  const numeric = sanitizeNumber(value);
  if (numeric === null) return null;
  if (field === "lat" && (numeric < -90 || numeric > 90)) {
    throw new HttpsError("invalid-argument", "Latitud fuera de rango.");
  }
  if (field === "lng" && (numeric < -180 || numeric > 180)) {
    throw new HttpsError("invalid-argument", "Longitud fuera de rango.");
  }
  return numeric;
}

function sanitizeStringArray(value) {
  const source = Array.isArray(value) ? value : [value];
  return source
    .slice(0, 100)
    .map((entry) => sanitizeString(entry, 500))
    .filter(Boolean);
}

function sanitizeContact(value) {
  if (typeof value === "string") return sanitizeString(value, 500);
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;

  const contact = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!CONTACT_FIELDS.has(key)) continue;
    const cleaned = sanitizeString(entry, 500);
    if (cleaned) contact[key] = cleaned;
  }
  return Object.keys(contact).length > 0 ? contact : undefined;
}

function sanitizeTranslations(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const translations = {};

  for (const locale of ["es", "en", "pt"]) {
    const source = value[locale];
    if (!source || typeof source !== "object" || Array.isArray(source)) continue;
    const translated = {};
    for (const [field, entry] of Object.entries(source)) {
      if (!TRANSLATION_FIELDS.has(field)) continue;
      if (Array.isArray(entry)) {
        const list = sanitizeStringArray(entry);
        if (list.length > 0) translated[field] = list;
      } else {
        const cleaned = sanitizeString(entry, field === "descripcion" ? 6000 : 1000);
        if (cleaned) translated[field] = cleaned;
      }
    }
    if (Object.keys(translated).length > 0) translations[locale] = translated;
  }

  return Object.keys(translations).length > 0 ? translations : undefined;
}

function sanitizeItemData(nodeKey, itemData) {
  if (!itemData || typeof itemData !== "object" || Array.isArray(itemData)) {
    throw new HttpsError("invalid-argument", "Contenido inválido.");
  }

  const allowedFields = NODE_FIELDS[nodeKey] || [];
  const sanitized = {};

  for (const field of allowedFields) {
    if (!(field in itemData)) continue;
    const value = itemData[field];

    if (nodeKey === "hospedajes" && field === "mapsUrl") {
      const mapsUrl = sanitizeGoogleMapsUrl(value);
      if (mapsUrl) sanitized.mapsUrl = mapsUrl;
      continue;
    }
    if (nodeKey === "hospedajes" && field === "precio") {
      const price = sanitizeLodgingPrice(value);
      if (price !== null) sanitized.precio = price;
      continue;
    }

    if (IMAGE_FIELDS.has(field)) {
      const image = sanitizeImageUrl(value, field);
      if (image) sanitized[field] = image;
      continue;
    }
    if (field === "translations") {
      const translations = sanitizeTranslations(value);
      if (translations) sanitized.translations = translations;
      continue;
    }
    if (field === "contacto") {
      const contacto = sanitizeContact(value);
      if (contacto !== undefined) sanitized.contacto = contacto;
      continue;
    }
    if (ARRAY_FIELDS.has(field)) {
      const list = sanitizeStringArray(value);
      if (list.length > 0) sanitized[field] = list;
      continue;
    }
    if (NUMBER_FIELDS.has(field)) {
      const numeric = field === "lat" || field === "lng"
        ? sanitizeCoordinates(field, value)
        : sanitizeNumber(value);
      if (numeric !== null) sanitized[field] = numeric;
      continue;
    }
    if (BOOLEAN_FIELDS.has(field)) {
      if (typeof value === "boolean") sanitized[field] = value;
      continue;
    }

    const cleaned = sanitizeString(
      value,
      field === "descripcion" || field === "intro" ? 6000 : 1000,
    );
    if (cleaned) sanitized[field] = cleaned;
  }

  const required = REQUIRED_FIELDS[nodeKey] || [];
  for (const field of required) {
    const current = sanitized[field];
    if (typeof current !== "string" || !current.trim()) {
      throw new HttpsError(
        "invalid-argument",
        `Campo requerido faltante: ${field}.`,
      );
    }
  }

  if (Object.keys(sanitized).length === 0) {
    throw new HttpsError("invalid-argument", "Payload vacío.");
  }

  return sanitized;
}

module.exports = {
  NODE_FIELDS,
  REQUIRED_FIELDS,
  isFirebaseStorageUrl,
  sanitizeItemData,
  sanitizeTranslations,
  sanitizeGoogleMapsUrl,
  sanitizeLodgingPrice,
};
