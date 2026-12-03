// Esquemas que describen el contenido editorial anidado de cada nodo del CMS.
// El editor genérico AdminSectionEditor se construye a partir de estos esquemas.
//
// Tipos de campo soportados:
//   - "text":     input de una línea
//   - "textarea": texto largo
//   - "select":   lista desplegable (requiere `options: [{value,label}]`)
//   - "image":    imagen (subida de archivo + URL)
//   - "object":   objeto anidado (requiere `fields: [...]`)
//   - "list":     lista de objetos (requiere `item: [...]` con los campos de cada fila)

// Campo de ubicación con mapa: sustituye los antiguos inputs de latitud/longitud.
// El editor coloca el punto haciendo clic en el mapa (edita lat/lng hermanos).
const UBICACION_FIELD = {
  name: "ubicacion",
  label: "Ubicación en el mapa",
  type: "geopoint",
  latKey: "lat",
  lngKey: "lng",
};

// Cuerpo extendido opcional: permite redactar la ficha como una noticia,
// con varios párrafos, en vez de limitarse a la descripción corta de tarjeta.
const CONTENIDO_FIELD = {
  name: "contenido",
  label: "Contenido detallado (estilo noticia)",
  type: "textarea",
};

// Fotos adicionales para la vista de detalle (además de la imagen principal).
const GALERIA_FIELD = {
  name: "galeria",
  label: "Galería de fotos adicionales",
  type: "gallery",
  max: 6,
};

const ACTIVE_FIELD = {
  name: "active",
  label: "Publicado",
  type: "boolean",
  defaultValue: true,
};

const TRANSLATIONS_FIELD = {
  name: "translations",
  label: "Traducciones opcionales",
  type: "object",
  fields: [
    {
      name: "es",
      label: "Español",
      type: "object",
      fields: [
        { name: "nombre", label: "Nombre", type: "text" },
        { name: "titulo", label: "Título", type: "text" },
        { name: "descripcion", label: "Descripción", type: "textarea" },
      ],
    },
    {
      name: "en",
      label: "English",
      type: "object",
      fields: [
        { name: "nombre", label: "Name", type: "text" },
        { name: "titulo", label: "Title", type: "text" },
        { name: "descripcion", label: "Description", type: "textarea" },
      ],
    },
    {
      name: "pt",
      label: "Português",
      type: "object",
      fields: [
        { name: "nombre", label: "Nome", type: "text" },
        { name: "titulo", label: "Título", type: "text" },
        { name: "descripcion", label: "Descrição", type: "textarea" },
      ],
    },
  ],
};

const ESTABLECIMIENTO_FIELDS = [
  { name: "id", label: "ID estable", type: "text" },
  ACTIVE_FIELD,
  { name: "nombre", label: "Nombre", type: "text" },
  { name: "actividad", label: "Servicio / Actividad", type: "text" },
  { name: "contacto", label: "Teléfono / Contacto", type: "text" },
  { name: "descripcion", label: "Descripción", type: "textarea" },
  { name: "imagen", label: "Imagen", type: "image" },
  { name: "thumbnail", label: "Miniatura", type: "image" },
  UBICACION_FIELD,
  CONTENIDO_FIELD,
  GALERIA_FIELD,
  TRANSLATIONS_FIELD,
];

const COOPERATIVA_FIELDS = [
  { name: "id", label: "ID estable", type: "text" },
  ACTIVE_FIELD,
  { name: "nombre", label: "Nombre de la cooperativa", type: "text" },
  { name: "ruta", label: "Ruta", type: "text" },
  { name: "procedencia", label: "Procedencia", type: "text" },
  UBICACION_FIELD,
  CONTENIDO_FIELD,
  TRANSLATIONS_FIELD,
];

export const SECTION_SCHEMAS = {
  actividades: {
    title: "Actividades turísticas",
    description:
      "Texto introductorio y listado de actividades del archipiélago.",
    fields: [
      {
        name: "descripcion",
        label: "Introducción",
        type: "textarea",
      },
      {
        name: "listado",
        label: "Listado de actividades",
        type: "list",
        itemLabel: "Actividad",
        item: [
          { name: "id", label: "ID estable", type: "text" },
          ACTIVE_FIELD,
          { name: "nombre", label: "Nombre", type: "text" },
          { name: "descripcion", label: "Descripción", type: "textarea" },
          {
            name: "icono",
            label: "Ícono",
            type: "select",
            options: [
              { value: "water", label: "Agua / deportes acuáticos" },
              { value: "walk", label: "Caminata" },
              { value: "tree", label: "Naturaleza / manglar" },
              { value: "glass", label: "Vida nocturna" },
              { value: "fish", label: "Pesca" },
              { value: "beach", label: "Playa" },
            ],
          },
          { name: "imagen", label: "Imagen", type: "image" },
          { name: "thumbnail", label: "Miniatura", type: "image" },
          UBICACION_FIELD,
          CONTENIDO_FIELD,
          GALERIA_FIELD,
          TRANSLATIONS_FIELD,
        ],
      },
    ],
  },

  gastronomia: {
    title: "Gastronomía",
    description: "Establecimientos de alimentos y bebidas por isla.",
    fields: [
      {
        name: "jambeli",
        label: "Establecimientos en Jambelí",
        type: "list",
        itemLabel: "Establecimiento",
        item: ESTABLECIMIENTO_FIELDS,
      },
      {
        name: "sanGregorio",
        label: "Establecimientos en San Gregorio",
        type: "list",
        itemLabel: "Establecimiento",
        item: ESTABLECIMIENTO_FIELDS,
      },
      {
        name: "costaRica",
        label: "Establecimientos en Costa Rica",
        type: "list",
        itemLabel: "Establecimiento",
        item: ESTABLECIMIENTO_FIELDS,
      },
      {
        name: "santaClara",
        label: "Establecimientos en Santa Clara",
        type: "list",
        itemLabel: "Establecimiento",
        item: ESTABLECIMIENTO_FIELDS,
      },
    ],
  },

  hospedajes: {
    title: "Hospedaje",
    description: "Descripción general, alojamientos y tarifas referenciales.",
    fields: [
      { name: "descripcion", label: "Descripción general", type: "textarea" },
      {
        name: "jambeli",
        label: "Hospedajes en Jambelí",
        type: "list",
        itemLabel: "Hospedaje",
        item: ESTABLECIMIENTO_FIELDS,
      },
      {
        name: "tarifas",
        label: "Tarifas referenciales",
        type: "list",
        itemLabel: "Tarifa",
        item: [
          { name: "tipo", label: "Tipo de habitación", type: "text" },
          { name: "tarifa", label: "Tarifa", type: "text" },
        ],
      },
    ],
  },

  floraFauna: {
    title: "Flora y Fauna",
    description: "Biodiversidad: descripción general, fauna y flora.",
    fields: [
      {
        name: "descripcionGeneral",
        label: "Descripción general",
        type: "textarea",
      },
      {
        name: "fauna",
        label: "Fauna",
        type: "object",
        fields: [
          { name: "descripcion", label: "Descripción", type: "textarea" },
          {
            name: "especies",
            label: "Especies de fauna",
            type: "list",
            itemLabel: "Especie",
            item: [
              { name: "id", label: "ID estable", type: "text" },
              ACTIVE_FIELD,
              { name: "nombre", label: "Nombre común", type: "text" },
              {
                name: "nombreCientifico",
                label: "Nombre científico",
                type: "text",
              },
              { name: "grupo", label: "Grupo (Ave, Mamífero...)", type: "text" },
              { name: "imagen", label: "Imagen", type: "image" },
              { name: "thumbnail", label: "Miniatura", type: "image" },
              CONTENIDO_FIELD,
              GALERIA_FIELD,
              TRANSLATIONS_FIELD,
            ],
          },
        ],
      },
      {
        name: "flora",
        label: "Flora",
        type: "object",
        fields: [
          { name: "descripcion", label: "Descripción", type: "textarea" },
          {
            name: "especies",
            label: "Especies de flora",
            type: "list",
            itemLabel: "Especie",
            item: [
              { name: "id", label: "ID estable", type: "text" },
              ACTIVE_FIELD,
              { name: "nombreComun", label: "Nombre común", type: "text" },
              {
                name: "nombreCientifico",
                label: "Nombre científico",
                type: "text",
              },
              { name: "imagen", label: "Imagen", type: "image" },
              { name: "thumbnail", label: "Miniatura", type: "image" },
              CONTENIDO_FIELD,
              GALERIA_FIELD,
              TRANSLATIONS_FIELD,
            ],
          },
        ],
      },
    ],
  },

  eventos: {
    title: "Cultura y Patrimonio",
    description:
      "Manifestaciones culturales y patrimonio del archipiélago de Jambelí.",
    fields: [
      {
        name: "descripcionGeneral",
        label: "Descripción general",
        type: "textarea",
      },
      {
        name: "manifestaciones",
        label: "Manifestaciones culturales",
        type: "list",
        itemLabel: "Manifestación",
        item: [
          { name: "id", label: "ID estable", type: "text" },
          ACTIVE_FIELD,
          { name: "tipo", label: "Tipo", type: "text" },
          { name: "subtipo", label: "Subtipo / Título", type: "text" },
          { name: "descripcion", label: "Descripción", type: "textarea" },
          { name: "imagen", label: "Imagen", type: "image" },
          { name: "thumbnail", label: "Miniatura", type: "image" },
          CONTENIDO_FIELD,
          GALERIA_FIELD,
          TRANSLATIONS_FIELD,
        ],
      },
      {
        name: "patrimonio",
        label: "Patrimonio",
        type: "object",
        fields: [
          { name: "tangible", label: "Patrimonio tangible", type: "textarea" },
          {
            name: "intangible",
            label: "Patrimonio intangible",
            type: "textarea",
          },
        ],
      },
    ],
  },

  cooperativas: {
    title: "Transporte fluvial",
    description: "Cooperativas y rutas fluviales por destino.",
    fields: [
      {
        name: "jambeli",
        label: "Cooperativas ruta Jambelí",
        type: "list",
        itemLabel: "Cooperativa",
        item: COOPERATIVA_FIELDS,
      },
      {
        name: "sanGregorio",
        label: "Cooperativas ruta San Gregorio / Costa Rica",
        type: "list",
        itemLabel: "Cooperativa",
        item: COOPERATIVA_FIELDS,
      },
    ],
  },

  destinos: {
    title: "Destinos",
    description: "Lugares turísticos publicados con ficha, imágenes y coordenadas.",
    fields: [
      { name: "descripcion", label: "Introducción", type: "textarea" },
      {
        name: "listado",
        label: "Destinos publicados",
        type: "list",
        itemLabel: "Destino",
        item: [
          { name: "id", label: "ID estable", type: "text" },
          ACTIVE_FIELD,
          { name: "nombre", label: "Nombre", type: "text" },
          { name: "descripcion", label: "Descripción", type: "textarea" },
          { name: "isla", label: "Isla o zona", type: "text" },
          { name: "ubicacion", label: "Dirección o referencia", type: "text" },
          { name: "contacto", label: "Contacto", type: "text" },
          { name: "imagen", label: "Imagen principal", type: "image" },
          { name: "thumbnail", label: "Miniatura", type: "image" },
          UBICACION_FIELD,
          CONTENIDO_FIELD,
          GALERIA_FIELD,
          TRANSLATIONS_FIELD,
        ],
      },
    ],
  },

  blog: {
    title: "Blog y noticias",
    description: "Artículos turísticos publicados desde Firebase.",
    fields: [
      {
        name: "listado",
        label: "Artículos",
        type: "list",
        itemLabel: "Artículo",
        item: [
          { name: "id", label: "ID estable", type: "text" },
          ACTIVE_FIELD,
          { name: "titulo", label: "Título", type: "text" },
          { name: "descripcion", label: "Resumen", type: "textarea" },
          { name: "contenido", label: "Contenido", type: "textarea" },
          { name: "fecha", label: "Fecha", type: "text" },
          { name: "imagen", label: "Imagen principal", type: "image" },
          { name: "thumbnail", label: "Miniatura", type: "image" },
          GALERIA_FIELD,
          TRANSLATIONS_FIELD,
        ],
      },
    ],
  },

  comoLlegar: {
    title: "Cómo llegar",
    description: "Rutas y consejos oficiales para planificar la visita.",
    fields: [
      { name: "descripcion", label: "Introducción", type: "textarea" },
      {
        name: "rutas",
        label: "Rutas",
        type: "list",
        itemLabel: "Ruta",
        item: [
          { name: "id", label: "ID estable", type: "text" },
          ACTIVE_FIELD,
          { name: "titulo", label: "Título", type: "text" },
          { name: "tipo", label: "Medio de transporte", type: "text" },
          { name: "descripcion", label: "Indicaciones", type: "textarea" },
          { name: "puntoSalida", label: "Punto de salida", type: "text" },
          { name: "puntoLlegada", label: "Punto de llegada", type: "text" },
          { name: "duracion", label: "Duración", type: "text" },
          { name: "tarifa", label: "Tarifa referencial", type: "text" },
          { name: "imagen", label: "Imagen", type: "image" },
          { name: "thumbnail", label: "Miniatura", type: "image" },
          UBICACION_FIELD,
          TRANSLATIONS_FIELD,
        ],
      },
      {
        name: "consejos",
        label: "Consejos de viaje",
        type: "list",
        itemLabel: "Consejo",
        item: [
          { name: "id", label: "ID estable", type: "text" },
          ACTIVE_FIELD,
          { name: "titulo", label: "Título", type: "text" },
          { name: "descripcion", label: "Consejo", type: "textarea" },
          TRANSLATIONS_FIELD,
        ],
      },
    ],
  },

  paquetes: {
    title: "Paquetes turísticos",
    description: "Operadoras, recorridos, precios y servicios incluidos.",
    fields: [
      { name: "descripcion", label: "Introducción", type: "textarea" },
      {
        name: "operadoras",
        label: "Paquetes y operadoras",
        type: "list",
        itemLabel: "Paquete",
        item: [
          { name: "id", label: "ID estable", type: "text" },
          ACTIVE_FIELD,
          { name: "nombre", label: "Nombre", type: "text" },
          { name: "descripcion", label: "Descripción", type: "textarea" },
          { name: "incluye", label: "Incluye", type: "textarea" },
          { name: "duracion", label: "Duración", type: "text" },
          { name: "precio", label: "Precio referencial", type: "text" },
          { name: "contacto", label: "Contacto", type: "text" },
          { name: "isla", label: "Isla o zona", type: "text" },
          { name: "imagen", label: "Imagen principal", type: "image" },
          { name: "thumbnail", label: "Miniatura", type: "image" },
          UBICACION_FIELD,
          GALERIA_FIELD,
          TRANSLATIONS_FIELD,
        ],
      },
    ],
  },

  siteSettings: {
    title: "Configuración institucional",
    description: "Estadísticas, generalidades, contacto y redes sociales públicas.",
    fields: [
      {
        name: "stats",
        label: "Estadísticas",
        type: "object",
        fields: [
          { name: "published", label: "Publicados", type: "number" },
          { name: "modules", label: "Módulos activos", type: "number" },
          { name: "mapped", label: "Puntos en el mapa", type: "number" },
          { name: "events", label: "Eventos", type: "number" },
        ],
      },
      {
        name: "place",
        label: "Destino y generalidades",
        type: "object",
        fields: [
          { name: "name", label: "Nombre del destino", type: "text" },
          { name: "description", label: "Descripción general", type: "textarea" },
          { name: "altitude", label: "Altitud", type: "text" },
          { name: "population", label: "Población", type: "text" },
          { name: "province", label: "Provincia", type: "text" },
          { name: "currency", label: "Moneda", type: "text" },
          { name: "temperature", label: "Temperatura", type: "text" },
          { name: "timeZone", label: "Zona horaria", type: "text" },
          { name: "language", label: "Idioma", type: "text" },
          { name: "country", label: "País", type: "text" },
        ],
      },
      {
        name: "contact",
        label: "Contacto",
        type: "object",
        fields: [
          { name: "address", label: "Dirección", type: "text" },
          { name: "phone", label: "Teléfono", type: "text" },
          { name: "email", label: "Correo", type: "text" },
          { name: "schedule", label: "Horario", type: "text" },
        ],
      },
      {
        name: "social",
        label: "Redes sociales",
        type: "object",
        fields: [
          { name: "facebook", label: "Facebook", type: "text" },
          { name: "instagram", label: "Instagram", type: "text" },
          { name: "youtube", label: "YouTube", type: "text" },
          { name: "x", label: "X / Twitter", type: "text" },
        ],
      },
    ],
  },
};

/** Construye un valor vacío para un campo según su tipo. */
export function emptyValueForField(field) {
  if (field.defaultValue !== undefined) return field.defaultValue;
  switch (field.type) {
    case "list":
    case "gallery":
      return [];
    case "object":
      return emptyValueForFields(field.fields);
    case "number":
      return "";
    case "boolean":
      return false;
    default:
      return "";
  }
}

/** Construye un objeto vacío a partir de una lista de campos. */
export function emptyValueForFields(fields) {
  const out = {};
  for (const field of fields) {
    // El campo de mapa no guarda valor propio: inicializa sus lat/lng hermanos.
    if (field.type === "geopoint") {
      out[field.latKey || "lat"] = "";
      out[field.lngKey || "lng"] = "";
      continue;
    }
    out[field.name] = emptyValueForField(field);
  }
  return out;
}
