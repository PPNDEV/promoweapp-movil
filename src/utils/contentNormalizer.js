const ISLAND_NAMES = {
  jambeli: "Jambelí",
  costaRica: "Costa Rica",
  costarica: "Costa Rica",
  sanGregorio: "San Gregorio",
  sangregorio: "San Gregorio",
  santaClara: "Santa Clara",
};

export const CONTENT_MODULE_KEYS = [
  "destinos",
  "actividades",
  "gastronomia",
  "hospedajes",
  "eventos",
  "blog",
  "floraFauna",
  "cooperativas",
  "comoLlegar",
  "paquetes",
  "galeria",
];

function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function textValue(value) {
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim();
  }
  if (Array.isArray(value)) {
    return value.map(textValue).filter(Boolean).join(", ");
  }
  if (isObject(value)) {
    return ["telefono", "whatsapp", "email", "correo", "direccion"]
      .map((key) => textValue(value[key]))
      .filter(Boolean)
      .join(" · ");
  }
  return "";
}

function firstText(item, keys, fallback = "") {
  for (const key of keys) {
    const value = textValue(item?.[key]);
    if (value) return value;
  }
  return fallback;
}

function looksLikeRecord(value) {
  if (!isObject(value)) return false;
  return [
    "id",
    "nombre",
    "titulo",
    "title",
    "name",
    "cooperativa",
    "subtipo",
    "imagen",
    "image",
    "url",
    "bg",
    "lat",
    "lng",
  ].some((key) => value[key] !== undefined);
}

function directRecords(value, prefix, origin) {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      looksLikeRecord(item)
        ? [{ key: `${prefix}-${index}`, item, origin }]
        : [],
    );
  }
  if (!isObject(value)) return [];
  if (looksLikeRecord(value)) return [{ key: prefix, item: value, origin }];
  return Object.entries(value).flatMap(([key, item]) =>
    looksLikeRecord(item) ? [{ key, item, origin }] : [],
  );
}

function sectionRecords(value, prefix, origin, extra = {}) {
  return directRecords(value, prefix, origin).map((entry) => ({
    ...entry,
    item: { ...entry.item, ...extra },
  }));
}

function nestedSectionRecords(value, prefix, origin) {
  if (!isObject(value)) return directRecords(value, prefix, origin);
  return Object.entries(value).flatMap(([key, child]) =>
    looksLikeRecord(child)
      ? [{ key: `${prefix}-${key}`, item: child, origin }]
      : sectionRecords(child, `${prefix}-${key}`, origin, { categoria: key }),
  );
}

function recordsByIsland(value, type, origin) {
  if (!isObject(value)) return directRecords(value, type, origin);
  return Object.entries(ISLAND_NAMES).flatMap(([key, island]) =>
    sectionRecords(value[key], `${type}-${key}`, origin, { isla: island }),
  );
}

function explicitEditorialEntries(nodeKey, value) {
  const source = isObject(value) ? value : {};
  switch (nodeKey) {
    case "actividades":
      return sectionRecords(source.listado, "actividades-listado", "editorial");
    case "gastronomia":
    case "hospedajes":
    case "cooperativas":
      return recordsByIsland(source, nodeKey, "editorial");
    case "eventos":
      return [
        ...sectionRecords(
          source.manifestaciones || source.listado,
          "eventos-manifestaciones",
          "editorial",
        ),
        ...nestedSectionRecords(source.patrimonio, "eventos-patrimonio", "editorial"),
      ];
    case "floraFauna":
      return [
        ...sectionRecords(source.flora?.especies, "flora", "editorial", {
          tipo: "Flora",
        }),
        ...sectionRecords(source.fauna?.especies, "fauna", "editorial", {
          tipo: "Fauna",
        }),
      ];
    case "comoLlegar":
      return [
        ...recordsByIsland(source, nodeKey, "editorial"),
        ...sectionRecords(
          source.rutas || source.listado,
          "como-llegar-rutas",
          "editorial",
        ),
        ...sectionRecords(
          source.consejos,
          "como-llegar-consejos",
          "editorial",
          { categoria: "Consejo" },
        ),
      ];
    case "paquetes":
      return sectionRecords(
        source.operadoras || source.paquetes || source.listado,
        "paquetes",
        "editorial",
      );
    case "destinos":
    case "blog":
    case "galeria":
      return directRecords(source.listado || value, nodeKey, "editorial");
    default:
      return [];
  }
}

export function isVisibleContent(item) {
  const state = textValue(item?.estado ?? item?.status).toLowerCase();
  return (
    item?.active !== false &&
    item?.activo !== false &&
    state !== "inactivo" &&
    state !== "inactive"
  );
}

export function localizeRecord(raw, language = "es") {
  const translations = isObject(raw?.translations) ? raw.translations : {};
  const spanish = isObject(translations.es) ? translations.es : {};
  const selected = isObject(translations[language])
    ? translations[language]
    : {};
  return { ...raw, ...spanish, ...selected };
}

function normalizeCoordinate(value, min, max) {
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max
    ? number
    : null;
}

function normalizeItem(nodeKey, entry, index, language) {
  const localized = localizeRecord(entry.item, language);
  const id = firstText(
    entry.item,
    ["id", "uid", "slug"],
    `${nodeKey}-${entry.key || index}`,
  );
  const titleKeys =
    nodeKey === "eventos"
      ? ["nombre", "titulo", "title", "name", "subtipo", "tipo"]
      : ["nombre", "titulo", "title", "name", "cooperativa", "nombreComun"];
  const title = firstText(localized, titleKeys);
  const description = firstText(localized, [
    "descripcion",
    "description",
    "resumen",
    "summary",
    "contenido",
    "detalle",
  ]);
  const image = firstText(entry.item, [
    "imagen",
    "image",
    "imageUrl",
    "heroImage",
    "foto",
    "photo",
    "cover",
    "bg",
    "url",
    "url_archivo",
  ]);
  // Variantes que produce el pipeline de imágenes: alimentan el srcset.
  const thumbnail =
    firstText(entry.item, ["thumbnail", "miniatura"]) || image;
  const card = firstText(entry.item, ["card"]) || "";
  const small = firstText(entry.item, ["small"]) || "";
  const island = firstText(localized, ["isla", "sector", "comunidad"]);
  const location = firstText(localized, [
    "ubicacion",
    "location",
    "direccion",
    "lugar",
    "zona",
    "puntoSalida",
    "procedencia",
  ]);
  const contactText = firstText(localized, [
    "contacto",
    "telefono",
    "celular",
    "phone",
    "email",
    "correo",
  ]);
  const category = firstText(localized, [
    "categoria",
    "category",
    "tipo",
    "subtipo",
    "actividad",
  ]);

  return {
    ...localized,
    id,
    contentType: nodeKey,
    title,
    description,
    image,
    thumbnail,
    card,
    small,
    island,
    location,
    contactText,
    category,
    latitude: normalizeCoordinate(
      entry.item.lat ?? entry.item.latitude ?? entry.item.latitud,
      -90,
      90,
    ),
    longitude: normalizeCoordinate(
      entry.item.lng ?? entry.item.longitude ?? entry.item.longitud,
      -180,
      180,
    ),
    origin: entry.origin,
    raw: entry.item,
  };
}

/**
 * Adapta únicamente las estructuras conocidas de cada módulo. No recorre el
 * árbol de forma recursiva: textos introductorios, tarifas y metadatos nunca
 * se convierten en publicaciones.
 */
export function normalizeContentNode(
  value,
  nodeKey,
  listingsValue = null,
  language = "es",
) {
  const entries = [
    ...explicitEditorialEntries(nodeKey, value),
    ...directRecords(listingsValue, `listing-${nodeKey}`, "listing"),
  ];
  const seen = new Set();

  return entries
    .filter(({ item }) => isVisibleContent(item))
    .map((entry, index) => normalizeItem(nodeKey, entry, index, language))
    .filter((item) => {
      if (!item.title && !(nodeKey === "galeria" && item.image)) return false;
      const uniqueKey = `${item.origin}:${item.id}`;
      if (seen.has(uniqueKey)) return false;
      seen.add(uniqueKey);
      return true;
    });
}

function replaceLegacyBrand(text) {
  return typeof text === "string"
    ? text.replace(/\bvisit[\s-]+santa[\s-]+rosa\b/gi, "Promoweapp")
    : text;
}

export function normalizeHeroSlides(value, language = "es") {
  return directRecords(value, "hero", "editorial")
    .filter(({ item }) => isVisibleContent(item))
    .map((entry, index) => {
      const localized = localizeRecord(entry.item, language);
      for (const field of ["title", "titulo", "tag", "eyebrow", "sub", "subtitle", "descripcion", "cta", "alt"]) {
        if (field in localized) localized[field] = replaceLegacyBrand(localized[field]);
      }
      const bg = firstText(entry.item, ["bg", "imagen", "image", "url"]);
      return {
        ...localized,
        id: firstText(entry.item, ["id", "uid", "slug"], entry.key),
        bg,
        thumbnail:
          firstText(entry.item, ["thumbnail", "miniatura"]) || bg,
        card: firstText(entry.item, ["card"]) || "",
        wide: firstText(entry.item, ["wide"]) || "",
        order: Number(entry.item.order ?? index),
      };
    })
    .filter((slide) => slide.bg)
    .sort((left, right) => left.order - right.order);
}

export function dedupeHeroSlides(slides) {
  const seen = new Set();
  return slides.filter((slide) => {
    const key = String(slide.id || slide.bg);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function normalizeSiteSettings(value, language = "es") {
  if (!isObject(value)) return {};
  const localizedRoot = localizeRecord(value, language);
  return ["stats", "place", "contact", "social"].reduce((settings, key) => {
    if (isObject(localizedRoot[key])) {
      const section = localizeRecord(localizedRoot[key], language);
      if (key === "place" && "name" in section) section.name = replaceLegacyBrand(section.name);
      settings[key] = section;
    }
    return settings;
  }, {});
}
