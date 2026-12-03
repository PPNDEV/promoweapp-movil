const TYPE_CONFIG = {
  actividades: {
    moduleKey: "actividades",
    basePath: "/actividades",
    sectionKey: "actividades",
  },
  eventos: {
    moduleKey: "eventos",
    basePath: "/eventos",
    sectionKey: "eventos",
  },
  gastronomia: {
    moduleKey: "gastronomia",
    basePath: "/gastronomia",
    sectionKey: "gastronomia",
  },
  hospedaje: {
    moduleKey: "hospedajes",
    basePath: "/hospedaje",
    sectionKey: "hospedajes",
  },
  hospedajes: {
    moduleKey: "hospedajes",
    basePath: "/hospedaje",
    sectionKey: "hospedajes",
  },
  transporte: {
    moduleKey: "cooperativas",
    basePath: "/transporte",
    sectionKey: "cooperativas",
  },
  cooperativas: {
    moduleKey: "cooperativas",
    basePath: "/transporte",
    sectionKey: "cooperativas",
  },
  "flora-fauna": {
    moduleKey: "floraFauna",
    basePath: "/flora-fauna",
    sectionKey: "floraFauna",
  },
  floraFauna: {
    moduleKey: "floraFauna",
    basePath: "/flora-fauna",
    sectionKey: "floraFauna",
  },
  destinos: {
    moduleKey: "destinos",
    basePath: "/explorar/destinos",
    sectionKey: "destinos",
  },
  blog: {
    moduleKey: "blog",
    basePath: "/explorar/blog",
    sectionKey: "blog",
  },
  comoLlegar: {
    moduleKey: "comoLlegar",
    basePath: "/explorar/comoLlegar",
    sectionKey: "comoLlegar",
  },
  paquetes: {
    moduleKey: "paquetes",
    basePath: "/explorar/paquetes",
    sectionKey: "paquetes",
  },
};

function slugify(value) {
  return String(value || "contenido")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 56);
}

function shortHash(value) {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 33) ^ value.charCodeAt(index);
  }
  return (hash >>> 0).toString(36).slice(0, 7);
}

export function createContentSlug(item, title, scope = "") {
  const stablePart = `${scope}|${item?.origin || "editorial"}|${item?.id || title}`;
  return `${slugify(title)}-${shortHash(stablePart)}`;
}

export function buildDetailHref(type, item, title, scope = "") {
  const config = TYPE_CONFIG[type] || {
    basePath: `/explorar/${type}`,
  };
  return `${config.basePath}/${createContentSlug(item, title, scope || type)}`;
}

function fact(label, value) {
  return value ? { label, value: String(value) } : null;
}

function normalizeGallery(item) {
  return (Array.isArray(item?.galeria) ? item.galeria : [])
    .map((entry) =>
      typeof entry === "string"
        ? entry
        : entry?.url || entry?.imagen || entry?.image || "",
    )
    .filter(Boolean);
}

function translate(t, key, fallback, parameters) {
  if (typeof t !== "function") return fallback;
  const value = t(key, parameters);
  return value === key ? fallback : value;
}

function detailFromItem(type, item, t) {
  const config = TYPE_CONFIG[type] || TYPE_CONFIG[item?.contentType] || {
    moduleKey: item?.contentType,
    basePath: `/explorar/${item?.contentType || type}`,
    sectionKey: item?.contentType,
  };
  const sectionLabel = translate(
    t,
    `modules.${config.sectionKey}.title`,
    item?.contentType || "Contenido turístico",
  );
  const title = item?.title || item?.nombre || item?.titulo || "";
  const scope = `${config.moduleKey}-${item?.origin || "editorial"}`;
  const slug = createContentSlug(item, title, scope);
  return {
    type,
    moduleKey: config.moduleKey,
    sectionLabel,
    backLabel: translate(t, "detail.backTo", `Volver a ${sectionLabel}`, { section: sectionLabel }),
    title,
    badge: item?.category || item?.island || sectionLabel,
    description: item?.description || item?.descripcion || "",
    image: item?.image || item?.imagen || "",
    thumbnail: item?.thumbnail || item?.image || "",
    card: item?.card || "",
    facts: [
      fact(translate(t, "detail.facts.category", "Categoría"), item?.category),
      fact(translate(t, "detail.facts.island", "Isla o zona"), item?.island),
      fact(translate(t, "detail.facts.location", "Ubicación"), item?.location),
      fact(translate(t, "detail.facts.contact", "Contacto"), item?.contactText),
      fact(translate(t, "detail.facts.schedule", "Horario"), item?.horario || item?.fecha || item?.frecuencia),
      fact(translate(t, "detail.facts.price", "Tarifa"), item?.tarifa || item?.precio || item?.costo),
      fact(translate(t, "detail.facts.scientificName", "Nombre científico"), item?.nombreCientifico),
    ].filter(Boolean),
    body: String(item?.contenido || "").trim(),
    gallery: normalizeGallery(item),
    latitude: item?.latitude ?? null,
    longitude: item?.longitude ?? null,
    item,
    slug,
    href: `${config.basePath}/${slug}`,
  };
}

export function getContentDetails(type, content, t) {
  const config = TYPE_CONFIG[type] || { moduleKey: type };
  const items = Array.isArray(content?.[config.moduleKey])
    ? content[config.moduleKey]
    : [];
  return items.map((item) => detailFromItem(type, item, t));
}

export function getContentDetail(type, slug, content, t) {
  return getContentDetails(type, content, t).find((detail) => detail.slug === slug);
}

export function getSectionBasePath(type) {
  return TYPE_CONFIG[type]?.basePath || "/explorar";
}

export function getModuleType(moduleKey) {
  return (
    Object.entries(TYPE_CONFIG).find(
      ([type, config]) => type === moduleKey && config.moduleKey === moduleKey,
    )?.[0] || moduleKey
  );
}
