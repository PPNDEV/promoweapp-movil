import PromoSelect from "../components/PromoSelect.jsx";
import React from "../vendor/react.js";
// Recuperado de AdminSectionEditor-BdhYDrDl.js; ver RECOVERY.md.
import "../styles/leaflet.css";
import "../styles/admin-editor.css";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  H as Icon_H,
  M as Icon_M,
  X as Icon_X,
  ct as Icon_ct,
  d as Icon_d,
  et as Icon_et,
  i as Icon_i,
  lt as Icon_lt,
  t as Icon_t,
  y as Icon_y,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useContent, callBackend } from "./App.jsx";
import PublicationHistory from "../components/PublicationHistory.jsx";
import PublicationConflict from "../components/PublicationConflict.jsx";
import { isPublicationConflict, publicationErrorMessage, publicationAssetKey, syncSpanishEditorialEdits } from "../lib/publicationState.js";
import { t as Component_m } from "./AdminImageField.jsx";
import { n as h } from "./uploadService.jsx";
import { normalizeAdminDraft } from "../lib/adminDraft.js";
import { imageStorageKey } from "../lib/imageStorageKey.js";
import AdminConfirmDialog from "../components/AdminConfirmDialog.jsx";
import { googleMapsUrl, validLodgingPrice, lodgingDraftError } from "../lib/lodgingDetails.js";
import {
  a as g,
  n as _,
  r as Component_v,
  t as Component_y,
} from "../vendor/leaflet-ztFK6bhU.js";
var b = e(loadReact(), 1),
  x = loadJsxRuntime(),
  S = [-3.255, -80.118],
  C = [
    [-3.46, -80.56],
    [-3.08, -79.98],
  ];
function w(e) {
  return Number(e).toFixed(6);
}
function T({ onPick: e, disabled: t }) {
  return (
    g({
      click(n) {
        t || e(n.latlng.lat, n.latlng.lng);
      },
    }),
    null
  );
}
function E({
  label: e = `Ubicación en el mapa`,
  lat: t,
  lng: n,
  onChange: i,
  disabled: a = !1,
}) {
  let s = Number(t),
    c = Number(n),
    l = t !== `` && n !== `` && Number.isFinite(s) && Number.isFinite(c),
    u = l ? [s, c] : S;
  return (
    <div className={`admin-map-field admin-editor-field--wide`} role={`group`} aria-label={e}>
      <div className={`admin-map-field-head`}>
        <span className={`admin-editor-map-label`}>{e}</span>
        {l && !a && (
          <button
            type={`button`}
            className={`admin-map-clear`}
            onClick={() => i(``, ``)}
          >
            <Icon_ct aria-hidden={`true`} />
            {` Quitar punto`}
          </button>
        )}
      </div>
      <p
        className={`admin-map-hint`}
      >{`Haz clic en el mapa para ubicar el lugar. Arrastra para desplazarte y usa la rueda para acercar. También puedes ajustar los valores manualmente.`}</p>
      <div className={`admin-map-canvas`}>
        <_
          center={u}
          zoom={l ? 15 : 12}
          maxBounds={C}
          maxBoundsViscosity={0.5}
          scrollWheelZoom={!0}
          className={`admin-map-leaflet`}
        >
          <Component_y
            attribution={`© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>`}
            url={`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`}
          />
          <T
            onPick={(e, t) => {
              i(w(e), w(t));
            }}
            disabled={a}
          />
          {l && (
            <Component_v
              center={[s, c]}
              radius={9}
              pathOptions={{
                color: `#ffffff`,
                fillColor: `#0a7ea4`,
                fillOpacity: 0.95,
                opacity: 1,
                weight: 3,
              }}
            />
          )}
        </_>
        {!l && (
          <div className={`admin-map-placeholder`} aria-hidden={`true`}>
            <Icon_H />
            <span>{`Sin ubicación — haz clic para colocar el punto`}</span>
          </div>
        )}
      </div>
      <div className={`admin-map-coords`}>
        <label>
          <span>{`Latitud`}</span>
          <input
            type={`text`}
            inputMode={`decimal`}
            value={t ?? ``}
            onChange={(e) => i(e.target.value, n ?? ``)}
            placeholder={`-3.266700`}
            disabled={a}
          />
        </label>
        <label>
          <span>{`Longitud`}</span>
          <input
            type={`text`}
            inputMode={`decimal`}
            value={n ?? ``}
            onChange={(e) => i(t ?? ``, e.target.value)}
            placeholder={`-80.083300`}
            disabled={a}
          />
        </label>
      </div>
    </div>
  );
}
var D = {
    name: `ubicacion`,
    label: `Ubicación en el mapa`,
    type: `geopoint`,
    latKey: `lat`,
    lngKey: `lng`,
  },
  O = {
    name: `contenido`,
    label: `Contenido detallado (estilo noticia)`,
    type: `textarea`,
  },
  k = {
    name: `galeria`,
    label: `Galería de fotos adicionales`,
    type: `gallery`,
    max: 6,
  },
  A = {
    name: `active`,
    label: `Publicado`,
    type: `boolean`,
    defaultValue: !0,
  },
  j = {
    name: `translations`,
    label: `Traducciones opcionales`,
    type: `object`,
    fields: [
      {
        name: `es`,
        label: `Español`,
        type: `object`,
        fields: [
          {
            name: `nombre`,
            label: `Nombre`,
            type: `text`,
          },
          {
            name: `titulo`,
            label: `Título`,
            type: `text`,
          },
          {
            name: `descripcion`,
            label: `Descripción`,
            type: `textarea`,
          },
        ],
      },
      {
        name: `en`,
        label: `English`,
        type: `object`,
        fields: [
          {
            name: `nombre`,
            label: `Name`,
            type: `text`,
          },
          {
            name: `titulo`,
            label: `Title`,
            type: `text`,
          },
          {
            name: `descripcion`,
            label: `Description`,
            type: `textarea`,
          },
        ],
      },
      {
        name: `pt`,
        label: `Português`,
        type: `object`,
        fields: [
          {
            name: `nombre`,
            label: `Nome`,
            type: `text`,
          },
          {
            name: `titulo`,
            label: `Título`,
            type: `text`,
          },
          {
            name: `descripcion`,
            label: `Descrição`,
            type: `textarea`,
          },
        ],
      },
    ],
  },
  M = [
    {
      name: `id`,
      label: `ID estable`,
      type: `text`,
    },
    A,
    {
      name: `nombre`,
      label: `Nombre`,
      type: `text`,
    },
    {
      name: `actividad`,
      label: `Servicio / Actividad`,
      type: `text`,
    },
    { name: `ingredientes`, label: `Ingredientes (opcional)`, type: `textarea` },
    {
      name: `contacto`,
      label: `Teléfono / Contacto`,
      type: `text`,
    },
    {
      name: `descripcion`,
      label: `Descripción`,
      type: `textarea`,
    },
    {
      name: `imagen`,
      label: `Imagen`,
      type: `image`,
    },
    {
      name: `thumbnail`,
      label: `Miniatura`,
      type: `image`,
    },
    D,
    O,
    k,
    j,
  ],
  lodgingFields = M.flatMap(field => field.name === `descripcion` ? [field,
    { name: `precio`, label: `Precio por noche USD`, type: `number`, min: 0, step: `0.01`, help: `Opcional. Precio referencial por noche; puedes dejarlo vacío si todavía no está confirmado.` },
    { name: `mapsUrl`, label: `Enlace de Google Maps opcional`, type: `url`, placeholder: `https://maps.app.goo.gl/...`, help: `Pega el enlace del alojamiento desde Google Maps. No necesitas completar las coordenadas para usar este enlace.` },
  ] : field.name === `ubicacion` ? [{ ...field, label: `Punto en el mapa opcional` }] : [field]),
  N = [
    {
      name: `id`,
      label: `ID estable`,
      type: `text`,
    },
    A,
    {
      name: `nombre`,
      label: `Nombre de la cooperativa`,
      type: `text`,
    },
    {
      name: `ruta`,
      label: `Ruta`,
      type: `text`,
    },
    {
      name: `procedencia`,
      label: `Procedencia`,
      type: `text`,
    },
    D,
    O,
    j,
  ],
  ee = {
    actividades: {
      title: `Actividades turísticas`,
      description: `Texto introductorio y listado de actividades del archipiélago.`,
      fields: [
        {
          name: `descripcion`,
          label: `Introducción`,
          type: `textarea`,
        },
        {
          name: `listado`,
          label: `Listado de actividades`,
          type: `list`,
          itemLabel: `Actividad`,
          item: [
            {
              name: `id`,
              label: `ID estable`,
              type: `text`,
            },
            A,
            {
              name: `nombre`,
              label: `Nombre`,
              type: `text`,
            },
            {
              name: `descripcion`,
              label: `Descripción`,
              type: `textarea`,
            },
            {
              name: `icono`,
              label: `Ícono`,
              type: `select`,
              options: [
                {
                  value: `water`,
                  label: `Agua / deportes acuáticos`,
                },
                {
                  value: `walk`,
                  label: `Caminata`,
                },
                {
                  value: `tree`,
                  label: `Naturaleza / manglar`,
                },
                {
                  value: `glass`,
                  label: `Vida nocturna`,
                },
                {
                  value: `fish`,
                  label: `Pesca`,
                },
                {
                  value: `beach`,
                  label: `Playa`,
                },
              ],
            },
            {
              name: `imagen`,
              label: `Imagen`,
              type: `image`,
            },
            {
              name: `thumbnail`,
              label: `Miniatura`,
              type: `image`,
            },
            D,
            O,
            k,
            j,
          ],
        },
      ],
    },
    gastronomia: {
      title: `Gastronomía`,
      description: `Establecimientos de alimentos y bebidas por isla.`,
      fields: [
        {
          name: `jambeli`,
          label: `Establecimientos en Jambelí`,
          type: `list`,
          itemLabel: `Establecimiento`,
          item: M,
        },
        {
          name: `sanGregorio`,
          label: `Establecimientos en San Gregorio`,
          type: `list`,
          itemLabel: `Establecimiento`,
          item: M,
        },
        {
          name: `costaRica`,
          label: `Establecimientos en Costa Rica`,
          type: `list`,
          itemLabel: `Establecimiento`,
          item: M,
        },
        {
          name: `santaClara`,
          label: `Establecimientos en Santa Clara`,
          type: `list`,
          itemLabel: `Establecimiento`,
          item: M,
        },
      ],
    },
    hospedajes: {
      title: `Hospedaje`,
      description: `Descripción general, alojamientos y tarifas referenciales.`,
      fields: [
        {
          name: `descripcion`,
          label: `Descripción general`,
          type: `textarea`,
        },
        {
          name: `jambeli`,
          label: `Hospedajes en Jambelí`,
          type: `list`,
          itemLabel: `Hospedaje`,
          item: lodgingFields,
        },
        {
          name: `tarifas`,
          label: `Tarifas referenciales`,
          type: `list`,
          itemLabel: `Tarifa`,
          item: [
            {
              name: `tipo`,
              label: `Tipo de habitación`,
              type: `text`,
            },
            {
              name: `tarifa`,
              label: `Tarifa`,
              type: `text`,
            },
          ],
        },
      ],
    },
    floraFauna: {
      title: `Flora y Fauna`,
      description: `Biodiversidad: descripción general, fauna y flora.`,
      fields: [
        {
          name: `descripcionGeneral`,
          label: `Descripción general`,
          type: `textarea`,
        },
        {
          name: `fauna`,
          label: `Fauna`,
          type: `object`,
          fields: [
            {
              name: `descripcion`,
              label: `Descripción`,
              type: `textarea`,
            },
            {
              name: `especies`,
              label: `Especies de fauna`,
              type: `list`,
              itemLabel: `Especie`,
              item: [
                {
                  name: `id`,
                  label: `ID estable`,
                  type: `text`,
                },
                A,
                {
                  name: `nombre`,
                  label: `Nombre común`,
                  type: `text`,
                },
                {
                  name: `nombreCientifico`,
                  label: `Nombre científico`,
                  type: `text`,
                },
                {
                  name: `grupo`,
                  label: `Grupo (Ave, Mamífero...)`,
                  type: `text`,
                },
                {
                  name: `imagen`,
                  label: `Imagen`,
                  type: `image`,
                },
                {
                  name: `thumbnail`,
                  label: `Miniatura`,
                  type: `image`,
                },
                O,
                k,
                j,
              ],
            },
          ],
        },
        {
          name: `flora`,
          label: `Flora`,
          type: `object`,
          fields: [
            {
              name: `descripcion`,
              label: `Descripción`,
              type: `textarea`,
            },
            {
              name: `especies`,
              label: `Especies de flora`,
              type: `list`,
              itemLabel: `Especie`,
              item: [
                {
                  name: `id`,
                  label: `ID estable`,
                  type: `text`,
                },
                A,
                {
                  name: `nombreComun`,
                  label: `Nombre común`,
                  type: `text`,
                },
                {
                  name: `nombreCientifico`,
                  label: `Nombre científico`,
                  type: `text`,
                },
                {
                  name: `imagen`,
                  label: `Imagen`,
                  type: `image`,
                },
                {
                  name: `thumbnail`,
                  label: `Miniatura`,
                  type: `image`,
                },
                O,
                k,
                j,
              ],
            },
          ],
        },
      ],
    },
    eventos: {
      title: `Cultura y Patrimonio`,
      description: `Manifestaciones culturales y patrimonio del archipiélago de Jambelí.`,
      fields: [
        {
          name: `descripcionGeneral`,
          label: `Descripción general`,
          type: `textarea`,
        },
        {
          name: `manifestaciones`,
          label: `Manifestaciones culturales`,
          type: `list`,
          itemLabel: `Manifestación`,
          item: [
            {
              name: `id`,
              label: `ID estable`,
              type: `text`,
            },
            A,
            {
              name: `tipo`,
              label: `Tipo`,
              type: `text`,
            },
            {
              name: `subtipo`,
              label: `Subtipo / Título`,
              type: `text`,
            },
            {
              name: `descripcion`,
              label: `Descripción`,
              type: `textarea`,
            },
            {
              name: `imagen`,
              label: `Imagen`,
              type: `image`,
            },
            {
              name: `thumbnail`,
              label: `Miniatura`,
              type: `image`,
            },
            O,
            k,
            j,
          ],
        },
        {
          name: `patrimonio`,
          label: `Patrimonio`,
          type: `object`,
          fields: [
            {
              name: `tangible`,
              label: `Patrimonio tangible`,
              type: `textarea`,
            },
            {
              name: `intangible`,
              label: `Patrimonio intangible`,
              type: `textarea`,
            },
          ],
        },
      ],
    },
    cooperativas: {
      title: `Transporte fluvial`,
      description: `Cooperativas y rutas fluviales por destino.`,
      fields: [
        {
          name: `jambeli`,
          label: `Cooperativas ruta Jambelí`,
          type: `list`,
          itemLabel: `Cooperativa`,
          item: N,
        },
        {
          name: `sanGregorio`,
          label: `Cooperativas ruta San Gregorio / Costa Rica`,
          type: `list`,
          itemLabel: `Cooperativa`,
          item: N,
        },
      ],
    },
    destinos: {
      title: `Destinos`,
      description: `Lugares turísticos publicados con ficha, imágenes y coordenadas.`,
      fields: [
        {
          name: `descripcion`,
          label: `Introducción`,
          type: `textarea`,
        },
        {
          name: `listado`,
          label: `Destinos publicados`,
          type: `list`,
          itemLabel: `Destino`,
          item: [
            {
              name: `id`,
              label: `ID estable`,
              type: `text`,
            },
            A,
            {
              name: `nombre`,
              label: `Nombre`,
              type: `text`,
            },
            {
              name: `descripcion`,
              label: `Descripción`,
              type: `textarea`,
            },
            {
              name: `isla`,
              label: `Isla o zona`,
              type: `text`,
            },
            {
              name: `ubicacion`,
              label: `Dirección o referencia`,
              type: `text`,
            },
            {
              name: `contacto`,
              label: `Contacto`,
              type: `text`,
            },
            {
              name: `imagen`,
              label: `Imagen principal`,
              type: `image`,
            },
            {
              name: `thumbnail`,
              label: `Miniatura`,
              type: `image`,
            },
            D,
            O,
            k,
            j,
          ],
        },
      ],
    },
    blog: {
      title: `Blog y noticias`,
      description: `Artículos turísticos publicados desde Firebase.`,
      fields: [
        {
          name: `listado`,
          label: `Artículos`,
          type: `list`,
          itemLabel: `Artículo`,
          item: [
            {
              name: `id`,
              label: `ID estable`,
              type: `text`,
            },
            A,
            {
              name: `titulo`,
              label: `Título`,
              type: `text`,
            },
            {
              name: `descripcion`,
              label: `Resumen`,
              type: `textarea`,
            },
            {
              name: `contenido`,
              label: `Contenido`,
              type: `textarea`,
            },
            {
              name: `fecha`,
              label: `Fecha`,
              type: `text`,
            },
            {
              name: `imagen`,
              label: `Imagen principal`,
              type: `image`,
            },
            {
              name: `thumbnail`,
              label: `Miniatura`,
              type: `image`,
            },
            k,
            j,
          ],
        },
      ],
    },
    comoLlegar: {
      title: `Cómo llegar`,
      description: `Rutas y consejos oficiales para planificar la visita.`,
      fields: [
        {
          name: `descripcion`,
          label: `Introducción`,
          type: `textarea`,
        },
        {
          name: `rutas`,
          label: `Rutas`,
          type: `list`,
          itemLabel: `Ruta`,
          item: [
            {
              name: `id`,
              label: `ID estable`,
              type: `text`,
            },
            A,
            {
              name: `titulo`,
              label: `Título`,
              type: `text`,
            },
            {
              name: `tipo`,
              label: `Medio de transporte`,
              type: `text`,
            },
            {
              name: `descripcion`,
              label: `Indicaciones`,
              type: `textarea`,
            },
            {
              name: `puntoSalida`,
              label: `Punto de salida`,
              type: `text`,
            },
            {
              name: `puntoLlegada`,
              label: `Punto de llegada`,
              type: `text`,
            },
            {
              name: `duracion`,
              label: `Duración`,
              type: `text`,
            },
            {
              name: `tarifa`,
              label: `Tarifa referencial`,
              type: `text`,
            },
            {
              name: `imagen`,
              label: `Imagen`,
              type: `image`,
            },
            {
              name: `thumbnail`,
              label: `Miniatura`,
              type: `image`,
            },
            D,
            j,
          ],
        },
        {
          name: `consejos`,
          label: `Consejos de viaje`,
          type: `list`,
          itemLabel: `Consejo`,
          item: [
            {
              name: `id`,
              label: `ID estable`,
              type: `text`,
            },
            A,
            {
              name: `titulo`,
              label: `Título`,
              type: `text`,
            },
            {
              name: `descripcion`,
              label: `Consejo`,
              type: `textarea`,
            },
            j,
          ],
        },
      ],
    },
    paquetes: {
      title: `Paquetes turísticos`,
      description: `Operadoras, recorridos, precios y servicios incluidos.`,
      fields: [
        {
          name: `descripcion`,
          label: `Introducción`,
          type: `textarea`,
        },
        {
          name: `operadoras`,
          label: `Paquetes y operadoras`,
          type: `list`,
          itemLabel: `Paquete`,
          item: [
            {
              name: `id`,
              label: `ID estable`,
              type: `text`,
            },
            A,
            {
              name: `nombre`,
              label: `Nombre`,
              type: `text`,
            },
            {
              name: `descripcion`,
              label: `Descripción`,
              type: `textarea`,
            },
            {
              name: `incluye`,
              label: `Incluye`,
              type: `textarea`,
            },
            {
              name: `duracion`,
              label: `Duración`,
              type: `text`,
            },
            {
              name: `precio`,
              label: `Precio referencial`,
              type: `text`,
            },
            {
              name: `contacto`,
              label: `Contacto`,
              type: `text`,
            },
            {
              name: `isla`,
              label: `Isla o zona`,
              type: `text`,
            },
            {
              name: `imagen`,
              label: `Imagen principal`,
              type: `image`,
            },
            {
              name: `thumbnail`,
              label: `Miniatura`,
              type: `image`,
            },
            D,
            k,
            j,
          ],
        },
      ],
    },
    siteSettings: {
      title: `Configuración institucional`,
      description: `Estadísticas, generalidades, contacto y redes sociales públicas.`,
      fields: [
        {
          name: `stats`,
          label: `Estadísticas`,
          type: `object`,
          fields: [
            {
              name: `published`,
              label: `Publicados`,
              type: `number`,
            },
            {
              name: `modules`,
              label: `Módulos activos`,
              type: `number`,
            },
            {
              name: `mapped`,
              label: `Puntos en el mapa`,
              type: `number`,
            },
            {
              name: `events`,
              label: `Eventos`,
              type: `number`,
            },
          ],
        },
        {
          name: `place`,
          label: `Destino y generalidades`,
          type: `object`,
          fields: [
            {
              name: `name`,
              label: `Nombre del destino`,
              type: `text`,
            },
            {
              name: `description`,
              label: `Descripción general`,
              type: `textarea`,
            },
            {
              name: `altitude`,
              label: `Altitud`,
              type: `text`,
            },
            {
              name: `population`,
              label: `Población`,
              type: `text`,
            },
            {
              name: `province`,
              label: `Provincia`,
              type: `text`,
            },
            {
              name: `currency`,
              label: `Moneda`,
              type: `text`,
            },
            {
              name: `temperature`,
              label: `Temperatura`,
              type: `text`,
            },
            {
              name: `timeZone`,
              label: `Zona horaria`,
              type: `text`,
            },
            {
              name: `language`,
              label: `Idioma`,
              type: `text`,
            },
            {
              name: `country`,
              label: `País`,
              type: `text`,
            },
          ],
        },
        {
          name: `contact`,
          label: `Contacto`,
          type: `object`,
          fields: [
            {
              name: `address`,
              label: `Dirección`,
              type: `text`,
            },
            {
              name: `phone`,
              label: `Teléfono`,
              type: `text`,
            },
            {
              name: `email`,
              label: `Correo`,
              type: `text`,
            },
            {
              name: `schedule`,
              label: `Horario`,
              type: `text`,
            },
          ],
        },
        {
          name: `social`,
          label: `Redes sociales`,
          type: `object`,
          fields: [
            {
              name: `facebook`,
              label: `Facebook`,
              type: `text`,
            },
            {
              name: `instagram`,
              label: `Instagram`,
              type: `text`,
            },
            {
              name: `youtube`,
              label: `YouTube`,
              type: `text`,
            },
            {
              name: `x`,
              label: `X / Twitter`,
              type: `text`,
            },
          ],
        },
      ],
    },
  };
function P(e) {
  if (e.defaultValue !== void 0) return e.defaultValue;
  switch (e.type) {
    case `list`:
    case `gallery`:
      return [];
    case `object`:
      return F(e.fields);
    case `number`:
      return ``;
    case `boolean`:
      return !1;
    default:
      return ``;
  }
}
function F(e) {
  let t = {};
  for (let n of e) {
    if (n.type === `geopoint`) {
      ((t[n.latKey || `lat`] = ``), (t[n.lngKey || `lng`] = ``));
      continue;
    }
    t[n.name] = P(n);
  }
  return t;
}
function I(e) {
  return e == null ? e : structuredClone(e);
}
function L(e, t) {
  return t.reduce((e, t) => e?.[t], e);
}
function R(e, t, n) {
  if (t.length === 0) return n;
  let [r, ...i] = t;
  if (Array.isArray(e)) {
    let t = e.slice();
    return ((t[r] = R(t[r], i, n)), t);
  }
  let a = {
    ...(e || {}),
  };
  return ((a[r] = R(a[r], i, n)), a);
}
function z(e) {
  return e.join(`.`);
}
function B(e) {
  return e.split(`.`).map((e) => (/^\d+$/.test(e) ? Number(e) : e));
}
var V = [`nombre`, `nombreComun`, `titulo`, `subtipo`, `tipo`, `tarifa`];
function H(e, t, n) {
  const technicalFields = new Set([`id`, `lat`, `lng`, `latitude`, `longitude`, `active`, `activo`, `translations`, `galeria`, `thumbnail`]);
  const candidates = e.filter(field => field.name !== n && !technicalFields.has(field.name) && ![`image`, `object`, `list`, `gallery`, `geopoint`, `boolean`].includes(field.type) && typeof t?.[field.name] !== `object` && String(t?.[field.name] ?? ``).trim());
  const field = [`descripcion`, `resumen`, `detalle`, `ruta`, `direccion`, `contacto`, `procedencia`, `fecha`].map(name => candidates.find(field => field.name === name)).find(Boolean) || candidates[0];
  return (field ? String(t[field.name]).replace(/<[^>]*>/g, ` `).replace(/\s+/g, ` `).trim() : ``) || `Sin información adicional`;
}
function U(e, t, n) {
  let r = `${z(t)}.`,
    i = {};
  for (let [t, a] of Object.entries(e)) {
    if (!t.startsWith(r)) {
      i[t] = a;
      continue;
    }
    let e = t.slice(r.length),
      o = e.indexOf(`.`),
      s = o === -1 ? e : e.slice(0, o),
      c = Number(s);
    if (!Number.isInteger(c)) {
      i[t] = a;
      continue;
    }
    let l = n(c);
    if (l == null) continue;
    let u = o === -1 ? `` : e.slice(o);
    i[`${r}${l}${u}`] = a;
  }
  return i;
}
function W(e, t, n, r) {
  let i = ``,
    a = ``;
  for (let e of V)
    if (t?.[e]) {
      ((i = String(t[e])), (a = e));
      break;
    }
  if (!i) {
    let n = e.find((e) => e.type === `text` && e.name !== `id`);
    n && t?.[n.name] && ((i = String(t[n.name])), (a = n.name));
  }
  i ||= `${n} ${r + 1}`;
  let o = e.find((e) => e.type === `image`),
    s = o ? t?.[o.name] : ``;
  return {
    title: i,
    image: s,
    titleKey: a,
  };
}
function AdminSectionEditor({
  nodeKey: e,
  canEdit: t = !0,
  currentUser: n = null,
  onDirtyChange: r = () => {},
}) {
  let i = ee[e],
    { sections: a, contentErrors: l, upsertSection: u } = useContent(),
    d = a?.[e],
    f = l?.[`content/${e}`],
    [m, g] = (0, b.useState)(null),
    [_, v] = (0, b.useState)(null),
    [y, S] = (0, b.useState)({}),
    [C, w] = (0, b.useState)(!1),
    [T, E] = (0, b.useState)(``),
    [D, O] = (0, b.useState)(``),
    [k, A] = (0, b.useState)(null),
    [j, M] = (0, b.useState)(null),
    [baseRevision, setBaseRevision] = (0, b.useState)(undefined),
    [baseLoading, setBaseLoading] = (0, b.useState)(!1),
    [hasConflict, setHasConflict] = (0, b.useState)(!1),
    [itemError, setItemError] = (0, b.useState)(``),
    N = (0, b.useRef)(!1),
    P = n?.role === `administrador`,
    V = t && P;
  const loadCurrentSection = (0, b.useCallback)(async () => {
    setBaseLoading(!0); E(``);
    try {
      const state = (await callBackend(`adminGetContentState`, { nodeKey: e, kind: `section` })).data;
      const value = normalizeAdminDraft(state.data && typeof state.data === `object` ? state.data : F(i.fields), i.fields);
      g(value); v(I(value)); S({}); A(null); M(null);
      setBaseRevision(state.revision); setHasConflict(!1);
    } catch (error) { E(publicationErrorMessage(error, `No se pudo cargar la versión de edición.`)); }
    finally { setBaseLoading(!1); }
  }, [e, i]);
  (0, b.useEffect)(() => {
    if (N.current || d === void 0) return;
    if (!i) return;
    N.current = !0;
    if (P) { loadCurrentSection(); return; }
    let value = normalizeAdminDraft(d && typeof d == `object` ? d : F(i.fields), i.fields);
    (g(value), v(value));
  }, [d, i, P, loadCurrentSection]);
  let H = (0, b.useMemo)(
    () =>
      !m || !_
        ? !1
        : JSON.stringify(m) !== JSON.stringify(_) || Object.keys(y).length > 0,
    [m, _, y],
  );
  ((0, b.useEffect)(() => {
    r(H);
  }, [H, r]),
    (0, b.useEffect)(() => () => r(!1), [r]));
  let W = (e, t) => {
      (O(``), setItemError(``), g((n) => R(n, e, t)));
    },
    G = (e, t) => {
      O(``);
      let n = z(e);
      S((e) => {
        let r = {
          ...e,
        };
        return (t ? (r[n] = t) : delete r[n], r);
      });
    },
    q = (e, t) => {
      setItemError(``);
      let n = Array.isArray(L(m, e)) ? L(m, e) : [],
        r = n.length,
        i = {
          ...F(t.item),
          id: window.crypto?.randomUUID?.() || `item-${Date.now()}`,
        };
      (g((t) => R(t, e, [...n, i])),
        A({
          path: e,
          index: r,
          field: t,
          isNew: !0,
          originalValue: null,
          filesSnapshot: {
            ...y,
          },
        }));
    },
    J = (e, t) => {
      (g((n) =>
        R(
          n,
          e,
          (L(n, e) || []).filter((e, n) => n !== t),
        ),
      ),
        S((n) => U(n, e, (e) => (e === t ? null : e > t ? e - 1 : e))));
    },
    Y = (e, t, n) => {
      let r = L(m, e) || [],
        i = t + n;
      i < 0 ||
        i >= r.length ||
        (g((n) => {
          let r = (L(n, e) || []).slice();
          return (([r[t], r[i]] = [r[i], r[t]]), R(n, e, r));
        }),
        S((n) => U(n, e, (e) => (e === t ? i : e === i ? t : e))));
    },
    ne = async () => {
      if (!(!V || C || f || baseLoading || baseRevision === undefined || hasConflict)) {
        const fieldError = e === `hospedajes` ? lodgingDraftError(m, _) : null;
        if (fieldError) { E(fieldError.message); return; }
        (w(!0), E(``), O(``));
        try {
          let t = I(m);
          for (let [n, r] of Object.entries(y)) {
            let i = B(n),
              a = await h(r, e, publicationAssetKey(imageStorageKey(t, i)));
            t = R(t, i, a.image);
            let o = i.at(-1);
            [`imagen`, `image`, `bg`, `url`, `cover`].includes(o) &&
              ((t = R(t, [...i.slice(0, -1), `card`], a.card || ``)),
              (t = R(t, [...i.slice(0, -1), `small`], a.small || ``)),
              (t = R(t, [...i.slice(0, -1), `thumbnail`], a.thumbnail)));
          }
          t = syncSpanishEditorialEdits(t, _);
          const result = await u(e, t, { expectedRevision: baseRevision });
          setBaseRevision(result.data.revision);
          (g(t),
            v(t),
            S({}),
            O(`Cambios guardados y publicados.`));
        } catch (error) {
          setHasConflict(isPublicationConflict(error));
          E(publicationErrorMessage(error, `No se pudo guardar la sección.`));
        } finally {
          w(!1);
        }
      }
    },
    re = () => {
      (g(I(_)), S({}), E(``), O(``), A(null), M(null));
    },
    X = (e, t, n) => {
      setItemError(``);
      A({
        path: e,
        index: t,
        field: n,
        isNew: !1,
        originalValue: I(L(m, [...e, t])),
        filesSnapshot: {
          ...y,
        },
      });
    },
    Z = (e) => {
      if (e && k && i === ee.hospedajes) {
        const fieldError = lodgingDraftError(L(m, [...k.path, k.index]), k.originalValue);
        if (fieldError) {
          setItemError(fieldError.message);
          document.getElementById(`admin-field-${[...k.path, k.index, ...fieldError.path].join(`-`)}`)?.focus();
          return;
        }
      }
      setItemError(``);
      k &&
        (e ||
          (k.isNew
            ? g((e) => {
                let t = L(e, k.path) || [];
                return R(
                  e,
                  k.path,
                  t.filter((e, t) => t !== k.index),
                );
              })
            : g((e) => R(e, [...k.path, k.index], k.originalValue)),
          S(k.filesSnapshot)),
        A(null));
    },
    Q = (e, t) => {
      M({
        field: e,
        path: t,
        originalValue: I(L(m, t)),
        filesSnapshot: {
          ...y,
        },
      });
    },
    $ = (e) => {
      j &&
        (e || (g((e) => R(e, j.path, j.originalValue)), S(j.filesSnapshot)),
        M(null));
    };
  return (
    (0, b.useEffect)(() => {
      if (!k && !j) return;
      let e = document.body.style.overflow,
        previousFocus = document.activeElement,
        t = (e) => {
          e.key === `Escape` && (j ? $(!1) : Z(!1));
        };
      return (
        (document.body.style.overflow = `hidden`),
        window.addEventListener(`keydown`, t),
        () => {
          ((document.body.style.overflow = e),
            window.removeEventListener(`keydown`, t),
            previousFocus?.isConnected && previousFocus.focus?.());
        }
      );
    }, [k, j]),
    i ? (
      (f || T) && !m ? (
        <div
          className={`admin-table-card admin-section-load-error`}
          role={`alert`}
        >
          <h2>
            {`No se pudo cargar `}
            {i.title}
          </h2>
          <p>{`La edición está bloqueada para proteger el contenido publicado. Recarga la página e inténtalo de nuevo.`}</p>
          {T && <p>{T}</p>}
          {P && <button type="button" className="btn btn-outline" disabled={baseLoading} onClick={loadCurrentSection}>Volver a cargar</button>}
        </div>
      ) : m ? (
        <div className={`admin-section-editor`}>
          <div className={`admin-table-card`}>
            <div className={`admin-table-header`}>
              <div>
                <h2>{i.title}</h2>
                {i.description && (
                  <p className={`admin-section-subtitle`}>{i.description}</p>
                )}
              </div>
              <div className={`admin-section-actions`}>
                {H && (
                  <button
                    type={`button`}
                    className={`btn btn-outline`}
                    onClick={re}
                    disabled={C}
                  >{`Descartar`}</button>
                )}
                <button
                  type={`button`}
                  className={`btn btn-primary`}
                  onClick={ne}
                  disabled={!V || C || !H || !!f || baseLoading || baseRevision === undefined || hasConflict}
                >
                  {C ? (
                    <span className={`btn-spinner`} aria-hidden={`true`} />
                  ) : (
                    <Icon_et className={`inline-icon`} aria-hidden={`true`} />
                  )}
                  {C ? `Guardando...` : `Guardar y publicar`}
                </button>
              </div>
            </div>
            {!P && (
              <div
                className={`admin-readonly-note`}
              >{`Esta sección solo puede editarla un administrador.`}</div>
            )}
            {T && !hasConflict && <div className={`admin-alert admin-alert-error`}>{T}</div>}
            {hasConflict && <PublicationConflict onReload={loadCurrentSection} busy={C || baseLoading} />}
            {f && (
              <div
                className={`admin-alert admin-alert-error`}
                role={`alert`}
              >{`No se pudo cargar esta sección. La edición está bloqueada para proteger el contenido publicado. Recarga la página e inténtalo de nuevo.`}</div>
            )}
            {D && <div className={`admin-alert admin-alert-success`}>{D}</div>}
            <fieldset
              className={`admin-section-fields admin-section-main-fields`}
              disabled={!V || C || !!f || baseLoading}
            >
              {i.fields.map((e) => (
                <K
                  key={e.name}
                  field={e}
                  path={[e.name]}
                  draft={m}
                  files={y}
                  onChange={W}
                  onFileChange={G}
                  onAddItem={q}
                  onRemoveItem={J}
                  onMoveItem={Y}
                  onEditItem={X}
                  onEditField={Q}
                />
              ))}
            </fieldset>
          </div>
          {P && <PublicationHistory nodeKey={e} hasUnsavedChanges={H} onRestored={loadCurrentSection} />}
          {k && L(m, [...k.path, k.index]) !== void 0 && (
            <div className={`modal-overlay`} onClick={() => Z(!1)}>
              <div
                className={`modal-box admin-user-modal admin-section-item-modal`}
                onClick={(e) => e.stopPropagation()}
                role={`dialog`}
                aria-modal={`true`}
                aria-labelledby={`admin-list-modal-title`}
              >
                <div className={`admin-modal-header`}>
                  <h2 id={`admin-list-modal-title`}>
                    {k.isNew ? `Añadir` : `Editar`}
                    {` `}
                    {(k.field.itemLabel || `elemento`).toLowerCase()}
                  </h2>
                  <button
                    type={`button`}
                    className={`modal-close-btn admin-section-modal-close`}
                    onClick={() => Z(!1)}
                    aria-label={`Cerrar`}
                  >
                    <Icon_ct aria-hidden={`true`} />
                  </button>
                </div>
                <div className={`admin-section-modal-body`}>
                {itemError && <div className={`admin-alert admin-alert-error`} role={`alert`}>{itemError}</div>}
                <fieldset
                  className={`admin-section-fields admin-section-modal-fields admin-editor-form-grid`}
                  disabled={!V || C}
                >
                  {k.field.item.filter((field) => field.name !== `thumbnail`).map((e, t) => (
                    <K
                      key={e.name}
                      field={e}
                      path={[...k.path, k.index, e.name]}
                      draft={m}
                      files={y}
                      onChange={W}
                      onFileChange={G}
                      onAddItem={q}
                      onRemoveItem={J}
                      onMoveItem={Y}
                      onEditItem={X}
                      onEditField={Q}
                      displayMode={`form`}
                      shouldAutoFocus={t === 0}
                    />
                  ))}
                </fieldset>
                </div>
                <div className={`modal-actions`}>
                  <button
                    type={`button`}
                    className={`btn btn-outline`}
                    onClick={() => Z(!1)}
                    disabled={C}
                  >{`Cancelar`}</button>
                  <button
                    type={`button`}
                    className={`btn btn-primary`}
                    onClick={() => Z(!0)}
                  >
                    <Icon_d className={`inline-icon`} aria-hidden={`true`} />
                    {`Aplicar cambios`}
                  </button>
                </div>
              </div>
            </div>
          )}
          {j && (
            <div className={`modal-overlay`} onClick={() => $(!1)}>
              <div
                className={`modal-box admin-section-text-modal`}
                onClick={(e) => e.stopPropagation()}
                role={`dialog`}
                aria-modal={`true`}
                aria-labelledby={`admin-field-modal-title`}
              >
                <div className={`admin-modal-header`}>
                  <div>
                    <span
                      className={`admin-section-modal-eyebrow`}
                    >{`Contenido editorial`}</span>
                    <h2 id={`admin-field-modal-title`}>{j.field.label}</h2>
                  </div>
                  <button
                    type={`button`}
                    className={`modal-close-btn admin-section-modal-close`}
                    onClick={() => $(!1)}
                    aria-label={`Cerrar`}
                  >
                    <Icon_ct aria-hidden={`true`} />
                  </button>
                </div>
                <div className={`admin-section-modal-body`}>
                  <p
                    className={`admin-section-modal-help`}
                  >{`Edita este contenido y aplícalo al borrador. Se publicará cuando uses “Guardar y publicar”.`}</p>
                  <fieldset
                    className={`admin-section-fields admin-section-modal-fields`}
                    disabled={!V || C}
                  >
                    <K
                      field={j.field}
                      path={j.path}
                      draft={m}
                      files={y}
                      onChange={W}
                      onFileChange={G}
                      onAddItem={q}
                      onRemoveItem={J}
                      onMoveItem={Y}
                      onEditItem={X}
                      onEditField={Q}
                      displayMode={`form`}
                      shouldAutoFocus={!0}
                    />
                  </fieldset>
                </div>
                <div className={`modal-actions admin-section-modal-actions`}>
                  <button
                    type={`button`}
                    className={`btn btn-outline`}
                    onClick={() => $(!1)}
                  >{`Cancelar`}</button>
                  <button
                    type={`button`}
                    className={`btn btn-primary`}
                    onClick={() => $(!0)}
                  >
                    <Icon_d className={`inline-icon`} aria-hidden={`true`} />
                    {`Aplicar cambios`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className={`admin-loading`}>{`Cargando contenido...`}</div>
      )
    ) : (
      <div
        className={`admin-alert admin-alert-error`}
      >{`Sección desconocida.`}</div>
    )
  );
}
function K({
  field: e,
  path: t,
  draft: n,
  files: r,
  onChange: o,
  onFileChange: s,
  onAddItem: c,
  onRemoveItem: p,
  onMoveItem: h,
  onEditItem: g,
  onEditField: _,
  displayMode: v = `summary`,
  shouldAutoFocus: y = !1,
}) {
  const [pendingDelete, setPendingDelete] = React.useState(null);
  let b = L(n, t),
    S = `admin-field-${t.map((e) => String(e)).join(`-`)}`;
  if (e.type === `object`)
    return (
      <section className={`admin-section-object${v === `form` ? ` admin-editor-field--wide` : ``}`}>
        <div className={`admin-section-object-header`}>
          <h3>{e.label}</h3>
          <span>{`Contenido editorial`}</span>
        </div>
        <div className={`admin-section-object-body${v === `form` ? ` admin-editor-form-grid` : ``}`}>
          {e.fields.map((e) => (
            <K
              key={e.name}
              field={e}
              path={[...t, e.name]}
              draft={n}
              files={r}
              onChange={o}
              onFileChange={s}
              onAddItem={c}
              onRemoveItem={p}
              onMoveItem={h}
              onEditItem={g}
              onEditField={_}
              displayMode={v}
              shouldAutoFocus={y}
            />
          ))}
        </div>
      </section>
    );
  if (e.type === `list`) {
    let n = Array.isArray(b) ? b : [],
      r = e.itemLabel || `Elemento`,
      o = e.item.some((e) => e.type === `image`);
    return (
      <div className={`admin-section-group${v === `form` ? ` admin-editor-field--wide` : ``}`}>
        <div className={`admin-section-group-header`}>
          <h3 className={`admin-section-group-title`}>
            {e.label}
            {` (`}
            {n.length}
            {`)`}
          </h3>
          <button
            type={`button`}
            className={`btn btn-primary btn-sm`}
            onClick={() => c(t, e)}
          >
            <Icon_X className={`inline-icon`} aria-hidden={`true`} />
            {` Añadir`}
          </button>
        </div>
        {n.length === 0 ? (
          <p className={`admin-section-empty`}>
            {`Sin `}
            {r.toLowerCase()}
            {`s. Usa “Añadir” para crear el primero.`}
          </p>
        ) : (
          <div className={`admin-section-table-scroll`}>
            <table
              className={`admin-section-table admin-editor-table ${o ? `has-image` : `no-image`}`}
              aria-label={e.label}
            >
              <thead>
                <tr>
                  <th scope={`col`}>{`Orden`}</th>
                  {o && <th scope={`col`}>{`Imagen`}</th>}
                  <th scope={`col`}>{`Título`}</th>
                  <th scope={`col`}>{`Detalle`}</th>
                  <th scope={`col`}>{`Acciones`}</th>
                </tr>
              </thead>
              <tbody>
                {n.map((a, s) => {
                  let c = W(e.item, a, r, s),
                    m = H(e.item, a, c.titleKey);
                  return (
                    <tr key={s}>
                      <td data-label={`Orden`} className={`admin-editor-cell--order`}><span className={`admin-editor-order`}>{s + 1}</span></td>
                      {o && (
                        <td data-label={`Imagen`} className={`admin-editor-cell--image`}>
                          <span className={`admin-section-table-thumb`}>
                            {c.image ? (
                              <img src={c.image} alt={`Imagen de ${c.title}`} />
                            ) : (
                              <Icon_M aria-hidden={`true`} />
                            )}
                          </span>
                        </td>
                      )}
                      <td data-label={`Título`} className={`admin-editor-cell--title`}>
                        <strong className={`admin-section-table-title`}>
                          {c.title}
                        </strong>
                        <span className={`admin-section-table-type`}>{r}</span>
                      </td>
                      <td data-label={`Detalle`} className={`admin-editor-cell--detail`}>
                        <span className={`admin-section-table-detail`}>
                          {m}
                        </span>
                        {a?.id != null && <details className={`admin-editor-reference`}><summary>Referencia</summary><code>{String(a.id)}</code></details>}
                      </td>
                      <td data-label={`Acciones`} className={`admin-editor-cell--actions`}>
                        <span className={`admin-section-table-actions`}>
                          <button
                            type={`button`}
                            className={`action-btn move-btn icon-btn`}
                            onClick={() => h(t, s, -1)}
                            disabled={s === 0}
                            title={`Subir`}
                            aria-label={`Subir ${c.title}`}
                          >
                            <Icon_i aria-hidden={`true`} />
                          </button>
                          <button
                            type={`button`}
                            className={`action-btn move-btn icon-btn`}
                            onClick={() => h(t, s, 1)}
                            disabled={s === n.length - 1}
                            title={`Bajar`}
                            aria-label={`Bajar ${c.title}`}
                          >
                            <Icon_t aria-hidden={`true`} />
                          </button>
                          <button
                            type={`button`}
                            className={`action-btn edit-btn icon-btn`}
                            onClick={() => g(t, s, e)}
                            title={`Editar`}
                            aria-label={`Editar ${c.title}`}
                          >
                            <Icon_y aria-hidden={`true`} />
                            <span>{`Editar`}</span>
                          </button>
                          <button
                            type={`button`}
                            className={`action-btn del-btn icon-btn`}
                            onClick={() => setPendingDelete({ index: s, title: c.title })}
                            title={`Eliminar`}
                            aria-label={`Eliminar ${c.title}`}
                          >
                            <Icon_lt aria-hidden={`true`} />
                            <span>{`Eliminar`}</span>
                          </button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <AdminConfirmDialog
          open={!!pendingDelete}
          title={`Eliminar ${r.toLowerCase()}`}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => { p(t, pendingDelete.index); setPendingDelete(null); }}
        >
          {`Se quitará “${pendingDelete?.title || r}” del borrador. El contenido público cambiará cuando pulses “Guardar y publicar”. Puedes cancelar para conservarlo.`}
        </AdminConfirmDialog>
      </div>
    );
  }
  if (e.type === `gallery`) {
    let n = Array.isArray(b) ? b : [],
      i = e.max || 8,
      c = () => {
        n.length >= i || o(t, [...n, ``]);
      },
      l = (e) => {
        o(
          t,
          n.filter((t, n) => n !== e),
        );
        for (let i = e; i < n.length; i += 1) {
          let e = z([...t, i + 1]);
          s([...t, i], r[e] || null);
        }
      };
    return (
      <div className={`admin-section-group admin-gallery-field admin-editor-field--wide`}>
        <div className={`admin-section-group-header`}>
          <h3 className={`admin-section-group-title`}>
            {e.label}
            {` (`}
            {n.length}
            {`)`}
          </h3>
          <button
            type={`button`}
            className={`btn btn-primary btn-sm`}
            onClick={c}
            disabled={n.length >= i}
          >
            <Icon_X className={`inline-icon`} aria-hidden={`true`} />
            {` Añadir foto`}
          </button>
        </div>
        {n.length === 0 ? (
          <p
            className={`admin-section-empty`}
          >{`Sin fotos adicionales. Usa “Añadir foto”.`}</p>
        ) : (
          <div className={`admin-gallery-grid`}>
            {n.map((e, n) => {
              let i = [...t, n],
                a = z(i);
              return (
                <div key={n} className={`admin-gallery-slot`}>
                  <Component_m
                    label={`Foto ${n + 1}`}
                    value={e || ``}
                    selectedFile={r[a] || null}
                    onFileChange={(e) => s(i, e)}
                    onUrlChange={(e) => o(i, e)}
                  />
                  <button
                    type={`button`}
                    className={`action-btn del-btn icon-btn admin-gallery-remove`}
                    onClick={() => l(n)}
                    title={`Eliminar foto`}
                    aria-label={`Eliminar foto ${n + 1}`}
                  >
                    <Icon_lt aria-hidden={`true`} />
                    {` Quitar`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
  if (e.type === `geopoint`) {
    let r = t.slice(0, -1),
      i = [...r, e.latKey || `lat`],
      a = [...r, e.lngKey || `lng`];
    return (
      <E
        label={e.label}
        lat={L(n, i) ?? ``}
        lng={L(n, a) ?? ``}
        onChange={(e, t) => {
          (o(i, e), o(a, t));
        }}
      />
    );
  }
  if (v === `summary`) {
    let n = String(b || ``).trim();
    return (
      <div className={`admin-section-copy-row`}>
        <div className={`admin-section-copy-label-wrap`}>
          <span className={`admin-section-copy-label`}>{e.label}</span>
          <span
            className={`admin-section-copy-status ${n ? `is-ready` : `is-empty`}`}
          >
            {n ? `Contenido configurado` : `Pendiente`}
          </span>
        </div>
        <p className={`admin-section-copy-preview ${n ? `` : `is-empty`}`}>
          {n || `Sin contenido. Pulsa Editar para completar este bloque.`}
        </p>
        <button
          type={`button`}
          className={`action-btn edit-btn icon-btn admin-section-copy-edit`}
          onClick={() => _(e, t)}
          title={`Editar ${e.label}`}
          aria-label={`Editar ${e.label}`}
        >
          <Icon_y aria-hidden={`true`} />
        </button>
      </div>
    );
  }
  if (e.type === `image`) {
    let n = z(t);
    return (
      <div className={`admin-editor-field--wide`}>
      <Component_m
        label={e.label}
        value={b || ``}
        selectedFile={r[n] || null}
        onFileChange={(e) => s(t, e)}
        onUrlChange={(e) => o(t, e)}
      />
      </div>
    );
  }
  return e.type === `boolean` ? (
    <label className={`admin-boolean-field admin-editor-field--wide`} htmlFor={S}>
      <input
        id={S}
        type={`checkbox`}
        checked={b !== !1}
        onChange={(e) => o(t, e.target.checked)}
        autoFocus={y}
      />
      <span>{e.label}</span>
    </label>
  ) : e.type === `number` ? (
    <div className={`modal-field`}>
      <label htmlFor={S}>{e.label}</label>
      <input
        id={S}
        type={`number`}
        value={typeof b === `string` && !validLodgingPrice(b) && e.name === `precio` ? `` : b ?? ``}
        min={e.min}
        step={e.step}
        aria-invalid={e.min === 0 && typeof b === `number` && !validLodgingPrice(b) ? `true` : undefined}
        aria-describedby={e.help ? `${S}-help` : undefined}
        onChange={(e) =>
          o(t, e.target.value === `` ? `` : Number(e.target.value))
        }
        autoFocus={y}
      />
      {e.help && <small id={`${S}-help`} className={`admin-field-help`}>{typeof b === `string` && b && !validLodgingPrice(b) ? `Precio guardado: ${b}. Se conserva mientras no lo cambies.` : !validLodgingPrice(b) ? `Usa un precio no negativo con hasta dos decimales.` : e.help}</small>}
    </div>
  ) : e.type === `select` ? (
    <div className={`modal-field`}>
      <label htmlFor={S}>{e.label}</label>
      <PromoSelect
        id={S}
        aria-label={e.label}
        value={b || ``}
        onChange={(e) => o(t, e.target.value)}
        autoFocus={y}
      >
        <option value={``}>{`— Seleccionar —`}</option>
        {e.options.map((e) => (
          <option key={e.value} value={e.value}>
            {e.label}
          </option>
        ))}
      </PromoSelect>
    </div>
  ) : e.type === `textarea` ? (
    <div className={`modal-field admin-editor-field--wide`}>
      <label htmlFor={S}>{e.label}</label>
      <textarea
        id={S}
        value={b || ``}
        onChange={(e) => o(t, e.target.value)}
        rows={4}
        autoFocus={y}
      />
    </div>
  ) : (
    <div className={`modal-field`}>
      <label htmlFor={S}>{e.label}</label>
      <input
        id={S}
        type={e.type === `url` ? `url` : `text`}
        value={b || ``}
        placeholder={e.placeholder}
        maxLength={e.type === `url` ? 2048 : undefined}
        aria-invalid={e.name === `mapsUrl` && b && !googleMapsUrl(b) ? `true` : undefined}
        aria-describedby={e.help ? `${S}-help` : undefined}
        onChange={(e) => o(t, e.target.value)}
        autoFocus={y}
      />
      {e.help && <small id={`${S}-help`} className={`admin-field-help`}>{e.name === `mapsUrl` && b && !googleMapsUrl(b) ? `Usa un enlace HTTPS de Google Maps o deja este campo vacío.` : e.help}</small>}
    </div>
  );
}
export { AdminSectionEditor as default };
