import { editorialTranslations } from "../locales/editorial-translations.js";

export const QUALITY_MODULES = Object.freeze({
  destinos: "Destinos",
  actividades: "Actividades",
  gastronomia: "Gastronomía",
  hospedajes: "Hospedajes",
  eventos: "Eventos y patrimonio",
  blog: "Blog",
  floraFauna: "Flora y fauna",
  cooperativas: "Transporte",
  comoLlegar: "Cómo llegar",
  paquetes: "Paquetes",
  galeria: "Galería",
});

export const QUALITY_REASONS = Object.freeze({
  titulo: "Título",
  foto: "Fotografía",
  descripcion: "Descripción",
  ubicacion: "Ubicación o recorrido",
  coordenadas: "Coordenadas",
  contacto: "Contacto",
  traduccion_en: "Traducción al inglés",
  traduccion_pt: "Traducción al portugués",
});

const titleFields = ["nombre", "titulo", "title", "name", "cooperativa", "nombreComun", "subtipo", "tipo"];
const descriptionFields = ["descripcion", "description", "resumen", "summary", "contenido", "detalle", "caption", "leyenda"];
const imageFields = ["imagen", "image", "imageUrl", "heroImage", "foto", "photo", "cover", "bg", "url", "url_archivo"];
const islands = { jambeli: "Jambelí", sanGregorio: "San Gregorio", sangregorio: "San Gregorio", costaRica: "Costa Rica", costarica: "Costa Rica", santaClara: "Santa Clara" };
const imageModules = new Set(["destinos", "actividades", "gastronomia", "hospedajes", "eventos", "blog", "floraFauna", "paquetes", "galeria"]);
const coordinateModules = new Set(["destinos", "gastronomia", "hospedajes"]);
const contactModules = new Set(["gastronomia", "hospedajes", "paquetes"]);

const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const entries = value => value && typeof value === "object" ? Object.entries(value).filter(([, item]) => item != null) : [];
const text = value => typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
const plain = value => text(value).replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;|&#xA0;/gi, " ").replace(/\s+/g, " ").trim();
const hasText = value => /[\p{L}\p{N}]/u.test(plain(value));
const firstText = (value, fields) => fields.map(field => text(value?.[field])).find(hasText) || "";
const normalized = value => plain(value).normalize("NFC").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'");
const knownTranslations = new Map(Object.entries(editorialTranslations).map(([source, translated]) => [normalized(source), translated]));

function isItem(value) {
  return record(value) && [...titleFields, ...imageFields, "id", "uid", "slug", "lat", "lng"]
    .some(field => value[field] != null);
}

function isPublished(item) {
  return item.active !== false && item.activo !== false
    && !["inactive", "inactivo", "borrador", "draft", "oculto"].includes(text(item.estado || item.status).toLowerCase());
}

function collectContainer(value, path, options = {}) {
  if (isItem(value)) return [{ item: value, path, ...options }];
  return entries(value).filter(([, item]) => isItem(item))
    .map(([key, item]) => ({ item, path: [...path, key], ...options }));
}

function collectIslands(value, options = {}) {
  return Object.entries(islands).flatMap(([key, island]) => collectContainer(value?.[key], [key], { island, ...options }));
}

/** Extract only actual catalog records, never editorial headers, settings or metadata. */
function sectionEntries(nodeKey, section) {
  const source = record(section) ? section : {};
  let rows;
  switch (nodeKey) {
    case "actividades":
      rows = collectContainer(source.listado, ["listado"]);
      break;
    case "gastronomia":
    case "hospedajes":
    case "cooperativas":
      rows = collectIslands(source);
      break;
    case "eventos":
      rows = collectContainer(source.manifestaciones ?? source.listado, [source.manifestaciones != null ? "manifestaciones" : "listado"]);
      for (const [key, value] of entries(source.patrimonio)) {
        rows.push(...collectContainer(value, ["patrimonio", key]));
      }
      break;
    case "floraFauna":
      rows = ["flora", "fauna"].flatMap(kind => collectContainer(source[kind]?.especies, [kind, "especies"], { group: kind === "flora" ? "Flora" : "Fauna" }));
      break;
    case "comoLlegar":
      rows = [
        ...collectIslands(source),
        ...collectContainer(source.rutas ?? source.listado, [source.rutas != null ? "rutas" : "listado"], { route: true }),
        ...collectContainer(source.consejos, ["consejos"], { advice: true }),
      ];
      break;
    case "paquetes": {
      const field = ["operadoras", "paquetes", "listado"].find(key => source[key] != null);
      rows = field ? collectContainer(source[field], [field]) : [];
      break;
    }
    default:
      rows = collectContainer(source.listado, ["listado"]);
  }
  // Older records may be a flat array or a map keyed by stable IDs.
  if (rows.length || Object.keys(islands).some(key => source[key] != null)) return rows;
  if (isItem(section) || Array.isArray(section)) return collectContainer(section, []);
  const editorialContainers = new Set(["listado", "manifestaciones", "patrimonio", "flora", "fauna", "rutas", "consejos", "operadoras", "paquetes", "translations", "metadata", "stats", "place", "contact", "social"]);
  return entries(section).filter(([key, item]) => !editorialContainers.has(key) && isItem(item))
    .map(([key, item]) => ({ item, path: [key] }));
}

function coordinate(item, aliases, min, max) {
  const value = aliases.map(key => item[key]).find(candidate => candidate !== null && candidate !== undefined && text(candidate) !== "");
  if (value == null || typeof value === "boolean") return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : null;
}

function hasContact(value) {
  if (Array.isArray(value)) return value.some(hasContact);
  if (record(value)) return ["telefono", "celular", "phone", "whatsapp", "email", "correo", "web", "website"]
    .some(field => hasContact(value[field]));
  return hasText(value);
}

function coveredByDictionary(value, language) {
  const source = normalized(value);
  if (!hasText(source)) return true;
  if (hasText(knownTranslations.get(source)?.[language])) return true;
  if (!/<[^>]+>/.test(text(value))) return false;
  return text(value).split(/(<[^>]+>)/g).filter(part => !/^<[^>]+>$/.test(part) && hasText(part))
    .every(part => hasText(knownTranslations.get(normalized(part))?.[language]));
}

function missingTranslations(item, language) {
  // Names and scientific names are deliberately excluded: keeping a proper name
  // unchanged does not mean its translation is missing.
  const spanish = record(item.translations?.es) ? item.translations.es : {};
  const native = record(item.translations?.[language]) ? item.translations[language] : {};
  return descriptionFields.filter(field => {
    const source = hasText(spanish[field]) ? spanish[field] : item[field];
    if (!hasText(source)) return false;
    const translated = native[field];
    if (hasText(translated) && (normalized(translated) !== normalized(source)
      || coveredByDictionary(source, language))) return false;
    // Includes known HTML prose and the exact dictionary fallback used by the site.
    if (coveredByDictionary(source, language)) return false;
    return true;
  });
}

function inspect(entry, nodeKey, origin) {
  const { item } = entry;
  const spanish = record(item.translations?.es) ? { ...item, ...item.translations.es } : item;
  const title = firstText(spanish, titleFields);
  const issues = [];
  const add = (code, detail) => issues.push({ code, label: QUALITY_REASONS[code], detail });
  if (!title) add("titulo", "Añade un nombre o título que permita identificar la ficha.");
  if (imageModules.has(nodeKey) && !imageFields.some(field => hasText(item[field]))) {
    add("foto", "Falta una fotografía principal.");
  }
  const descriptionAliases = nodeKey === "cooperativas" ? [...descriptionFields, "ruta", "procedencia"] : descriptionFields;
  if (nodeKey !== "galeria" && !descriptionAliases.some(field => hasText(spanish[field]))) {
    add("descripcion", "Falta texto descriptivo o información del servicio.");
  }
  const latitude = coordinate(item, ["lat", "latitude", "latitud"], -90, 90);
  const longitude = coordinate(item, ["lng", "longitude", "longitud"], -180, 180);
  const anyCoordinate = ["lat", "latitude", "latitud", "lng", "longitude", "longitud"].some(key => text(item[key]) !== "");
  if (!entry.advice && ((coordinateModules.has(nodeKey) && nodeKey !== "hospedajes") || anyCoordinate) && (latitude === null || longitude === null)) {
    add("coordenadas", "Completa un par de latitud y longitud válido para situar la ficha en el mapa.");
  }
  if ((nodeKey === "cooperativas" || (nodeKey === "comoLlegar" && entry.route)) && !entry.advice) {
    const hasRoute = hasText(item.ruta) || (hasText(item.puntoSalida || item.procedencia) && hasText(item.puntoLlegada || item.destino));
    if (!hasRoute) add("ubicacion", "Indica el recorrido o los puntos de salida y llegada.");
  }
  if (contactModules.has(nodeKey) && !["contacto", "telefono", "celular", "phone", "whatsapp", "email", "correo", "contact"]
    .some(field => hasContact(item[field]))) {
    add("contacto", "Añade un teléfono, correo u otro contacto del establecimiento u operadora.");
  }
  for (const language of ["en", "pt"]) {
    const fields = missingTranslations(item, language);
    if (fields.length) add(`traduccion_${language}`, `Falta traducción editorial del texto: ${fields.join(", ")}.`);
  }
  const id = firstText(item, ["id", "uid", "slug"]);
  const route = nodeKey === "cooperativas" ? "transporte" : nodeKey;
  return {
    key: `${nodeKey}:${id || `${origin}:${entry.path.join("/")}`}`,
    id, nodeKey, moduleLabel: QUALITY_MODULES[nodeKey],
    title: title || "Ficha sin título", origin,
    path: entry.path.join(" / ") || "Ficha principal",
    context: entry.island || firstText(item, ["isla", "sector", "comunidad"]) || entry.group || "",
    published: isPublished(item),
    editHref: `/admin/${route}`,
    issues,
  };
}

/** Pure report over raw CMS data. It does not translate, mutate, fetch or write. */
export function buildContentQualityReport(sections = {}, listings = {}, { includeHidden = false, excludedPaths = [] } = {}) {
  const rows = [];
  const seen = new Set();
  const failedPaths = new Set(excludedPaths);
  for (const nodeKey of Object.keys(QUALITY_MODULES)) {
    const groups = [
      { origin: "editorial", sourcePath: `content/${nodeKey}`, values: sectionEntries(nodeKey, sections?.[nodeKey]) },
      { origin: "listing", sourcePath: `content/listings/${nodeKey}`, values: collectContainer(listings?.[nodeKey], []) },
    ];
    for (const { origin, sourcePath, values } of groups) {
      if (failedPaths.has(sourcePath)) continue;
      for (const entry of values) {
        if (!includeHidden && !isPublished(entry.item)) continue;
        const row = inspect(entry, nodeKey, origin);
        // The same stable ID sometimes exists in the legacy editorial section
        // and its migrated listing. Report it once, using the editorial record.
        if (seen.has(row.key)) continue;
        seen.add(row.key);
        rows.push(row);
      }
    }
  }
  const incomplete = rows.filter(row => row.issues.length > 0);
  const byReason = Object.fromEntries(Object.keys(QUALITY_REASONS).map(reason => [reason, incomplete.filter(row => row.issues.some(issue => issue.code === reason)).length]));
  return { rows, incomplete, total: rows.length, complete: rows.length - incomplete.length, issueCount: rows.reduce((count, row) => count + row.issues.length, 0), byReason };
}

function searchable(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
}

export function filterContentQuality(rows, { module = "", reason = "", query = "" } = {}) {
  const search = searchable(query.trim());
  return rows.filter(row => (!module || row.nodeKey === module)
    && (!reason || row.issues.some(issue => issue.code === reason))
    && (!search || searchable([row.title, row.moduleLabel, row.context, row.id, row.path].join(" ")).includes(search)));
}
