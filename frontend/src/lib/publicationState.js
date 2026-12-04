export function isPublicationConflict(error) {
  return error?.details?.reason === "content-conflict"
    || error?.details?.reason === "pending-content-conflict"
    || error?.code === "functions/aborted" || error?.code === "aborted";
}

export function publicationErrorMessage(error, fallback = "No se pudo guardar la publicación.") {
  if (isPublicationConflict(error)) {
    return "Esta publicación cambió desde que la abriste. Tu borrador se conserva y no se ha sobrescrito lo publicado. Revisa el historial o carga la versión actual antes de volver a editar.";
  }
  return error?.message || fallback;
}

export function publicationTarget(entry = {}) {
  return {
    nodeKey: entry.nodeKey,
    kind: entry.kind || "section",
    ...(entry.id ? { id: entry.id } : {}),
  };
}

export function publicationAssetKey(base, newId = () => globalThis.crypto.randomUUID()) {
  return `v-${newId()}-${String(base || "image").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 38)}`;
}

export function publicationValueAt(data, path = []) {
  return path.reduce((value, key) => value && typeof value === "object" && Object.hasOwn(value, key) ? value[key] : undefined, data);
}

export function publicationValueWith(data, path, value, remove = false) {
  if (!path.length) return remove ? null : value;
  const [key, ...rest] = path;
  const result = Array.isArray(data) ? [...data] : { ...(data || {}) };
  if (remove && rest.length === 0) {
    if (Array.isArray(result)) result.splice(Number(key), 1);
    else delete result[key];
  } else Object.defineProperty(result, key, { value: publicationValueWith(publicationValueAt(data, [key]), rest, value, remove), enumerable: true, writable: true, configurable: true });
  return result;
}

function isPublicationRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value)
    && ["id", "nombre", "titulo", "title", "name", "cooperativa", "subtipo", "imagen", "image", "url", "bg", "lat", "lng"].some((key) => Object.hasOwn(value, key));
}

// The public catalogue accepts arrays, keyed collections, a single legacy
// record, and (for galleries) a `listado` collection. Insert into that same
// visible container so a successful save cannot leave a new record hidden.
// A legacy single record becomes the first list item; callers can preserve its
// existing public ID even when that ID was previously derived from its path.
export function publicationInsertionBase(data, id, { preferListado = false, legacyId } = {}) {
  if (typeof id !== "string" || !id || /[.#$\[\]/]/.test(id)) throw new Error("El código de la nueva publicación no es válido.");
  const containerPath = preferListado && data && typeof data === "object" && !Array.isArray(data) && Object.hasOwn(data, "listado") ? ["listado"] : [];
  const container = publicationValueAt(data, containerPath);
  if (Array.isArray(container)) return { data, path: [...containerPath, container.length], newItemId: id };
  if (isPublicationRecord(container)) {
    const original = !container.id && legacyId ? { ...container, id: legacyId } : container;
    return { data: publicationValueWith(data, containerPath, [original]), path: [...containerPath, 1], newItemId: id };
  }
  if (container != null && typeof container !== "object") throw new Error("La colección tiene un formato no editable. Revisa su estructura antes de añadir publicaciones.");
  if (container && Object.hasOwn(container, id)) throw new Error("Este código de publicación ya existe. Vuelve a abrir el formulario para generar uno nuevo.");
  return { data: data ?? {}, path: [...containerPath, id], newItemId: id };
}

export function publicationSectionData(data, path, itemData, remove = false) {
  // The section callable accepts an object, whereas RTDB normalizes an empty
  // object to absence. This also permits deleting a legacy record at the root.
  return publicationValueWith(data, path, itemData, remove) ?? {};
}

const spanishEditorialFields = new Set([
  "nombre", "titulo", "title", "name", "cooperativa", "nombrecomun", "commonname",
  "descripcion", "descripciongeneral", "description", "descriptiongeneral", "resumen", "summary",
  "contenido", "content", "detalle", "intro", "introduction", "caption", "leyenda", "sub", "subtitulo", "subtitle",
  "tag", "cta", "categoria", "category", "subtipo", "actividad", "grupo", "group", "heading", "text", "texto",
  "alt", "message", "mensaje", "bienvenida", "mision", "vision", "tangible", "intangible", "label", "frase",
  "frecuencia", "schedule", "horario", "horarios", "costoticket", "tarifa", "precio", "duracion", "ruta", "recorrido",
  "puntollegada", "puntosalida", "direccion", "address", "lugar", "zona", "ubicacion", "location", "procedencia",
  "isla", "island", "province", "provincia", "country", "pais", "incluye", "servicios", "amenities", "consejos", "instructions", "reglas",
]);

const sameEditorialValue = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const editorialObject = (value) => value && typeof value === "object" && !Array.isArray(value);

function previousEditorialArrayItem(item, items, index) {
  if (!editorialObject(item)) return items[index];
  let candidates = items.filter(editorialObject);
  if (item.id) candidates = candidates.filter((previous) => previous.id === item.id);
  const identical = candidates.filter((previous) => sameEditorialValue(previous, item));
  if (identical.length) return identical[0];
  if (candidates.length === 1) return candidates[0];
  // Unchanged Spanish overrides or image paths can identify legacy records
  // without IDs after a reorder. Never borrow another row's baseline by index.
  for (const key of ["translations", "url", "imagen", "image", "bg", "thumbnail"]) {
    const value = key === "translations" ? item.translations?.es : item[key];
    if (value == null || value === "") continue;
    const matching = candidates.filter((previous) => sameEditorialValue(key === "translations" ? previous.translations?.es : previous[key], value));
    if (matching.length === 1) return matching[0];
  }
  if (candidates.length && candidates.every((previous) => sameEditorialValue(previous, candidates[0]))) return candidates[0];
  return undefined;
}

// Keep an existing native Spanish override in step with the base ES field
// edited by these forms. Explicit edits to that override take precedence, and
// English/Portuguese content, identifiers, assets and missing overrides remain
// untouched. The returned tree does not mutate either input snapshot.
export function syncSpanishEditorialEdits(next, before) {
  if (Array.isArray(next)) {
    const previousItems = Array.isArray(before) ? before : editorialObject(before) ? Object.values(before) : [];
    return next.map((item, index) => syncSpanishEditorialEdits(item, previousEditorialArrayItem(item, previousItems, index)));
  }
  if (!editorialObject(next)) return next;
  const result = Object.fromEntries(Object.entries(next).map(([key, value]) => [key, key === "translations" ? value : syncSpanishEditorialEdits(value, editorialObject(before) ? before[key] : undefined)]));
  const previousSpanish = before?.translations?.es, nextSpanish = next.translations?.es;
  if (!editorialObject(previousSpanish) || !editorialObject(nextSpanish)) return result;
  const spanish = { ...nextSpanish };
  let changed = false;
  for (const [key, value] of Object.entries(next)) {
    if (!spanishEditorialFields.has(key.toLowerCase()) || typeof value !== "string") continue;
    if (!Object.hasOwn(previousSpanish, key) || !Object.hasOwn(nextSpanish, key)) continue;
    if (sameEditorialValue(value, before?.[key]) || !sameEditorialValue(nextSpanish[key], previousSpanish[key])) continue;
    spanish[key] = value;
    changed = true;
  }
  if (changed) result.translations = { ...next.translations, es: spanish };
  return result;
}

export function publicationItemPath(data, path, previousItem) {
  if (!previousItem || typeof previousItem !== "object") return path;
  const current = publicationValueAt(data, path);
  if (JSON.stringify(current) === JSON.stringify(previousItem)) return path;
  const id = previousItem.id;
  if (id) {
    // A keyed map keeps its record identity at the exact path even if old
    // imported records share an ID. Numeric positions inside arrays can move,
    // so a changed array entry still needs an unambiguous ID lookup.
    let container = data, stablePath = true;
    for (const key of path) {
      if (Array.isArray(container)) { stablePath = false; break; }
      container = publicationValueAt(container, [key]);
    }
    if (stablePath && current && !Array.isArray(current) && current.id === id) return path;
    const matches = [];
    function find(value, at = [], depth = 0) {
      if (!value || typeof value !== "object" || depth > 12) return;
      if (!Array.isArray(value) && value.id === id) matches.push(at);
      for (const [key, child] of Object.entries(value)) if (key !== "translations" && child && typeof child === "object") find(child, [...at, Array.isArray(value) ? Number(key) : key], depth + 1);
    }
    find(data);
    return matches.length === 1 ? matches[0] : null;
  }
  return null;
}

export function publicationDate(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(date)
    : "Fecha no disponible";
}

export function publicationAction(action) {
  if (/restore/i.test(action)) return "Restauración";
  if (/delete/i.test(action)) return "Eliminación";
  if (/approv/i.test(action)) return "Aprobación editorial";
  if (/reorder/i.test(action)) return "Cambio de orden";
  return "Publicación";
}

export function publicationNodeLabel(nodeKey) {
  return {
    actividades: "Actividades", actividadesEditorial: "Actividades editoriales",
    blog: "Blog y noticias", comoLlegar: "Cómo llegar", destinos: "Destinos",
    gastronomia: "Gastronomía", hospedajes: "Hospedajes", floraFauna: "Flora y fauna",
    eventos: "Eventos", cooperativas: "Transporte", galeria: "Galería",
    heroSlides: "Portada", portada: "Portada editorial", paquetes: "Paquetes turísticos",
    siteSettings: "Configuración institucional",
  }[nodeKey] || nodeKey;
}

function visibleValue(value) {
  if (value === undefined || value === null) return "Sin contenido";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

// Compare data without interpreting user-authored text as markup. Limits keep a
// large gallery or section from freezing the administrative comparison view.
export function summarizePublicationChanges(before, after, limit = 80) {
  const changes = [];
  let truncated = false;
  function visit(previous, current, path = "Publicación", depth = 0) {
    if (Object.is(previous, current)) return;
    if (changes.length >= limit) { truncated = true; return; }
    const previousObject = previous !== null && typeof previous === "object";
    const currentObject = current !== null && typeof current === "object";
    if (depth < 12 && (previousObject || currentObject)) {
      const keys = [...new Set([...Object.keys(previousObject ? previous : {}), ...Object.keys(currentObject ? current : {})])];
      if (keys.length) {
        for (const key of keys) visit(previousObject ? previous[key] : undefined, currentObject ? current[key] : undefined, path === "Publicación" ? key : `${path}.${key}`, depth + 1);
        return;
      }
    }
    if (JSON.stringify(previous) === JSON.stringify(current)) return;
    changes.push({ path, before: visibleValue(previous), after: visibleValue(current) });
  }
  visit(before, after);
  return { changes, truncated };
}
