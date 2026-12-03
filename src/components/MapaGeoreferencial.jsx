import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import {
  FaArrowRight,
  FaLayerGroup,
  FaMapMarkedAlt,
  FaSearch,
} from "react-icons/fa";
import "leaflet/dist/leaflet.css";
import { useContent } from "../context/useContent";
import ContentImage from "./ContentImage";
import { useLanguage } from "../context/useLanguage";

const MAP_CENTER = [-3.255, -80.118];
const MAP_BOUNDS = [
  [-3.46, -80.56],
  [-3.08, -79.98],
];
const MAP_INITIAL_ZOOM = 13;
const MAP_MIN_ZOOM = 10;
const MAP_MAX_ZOOM = 18;

// Solo metadatos de presentación por módulo. Las coordenadas provienen de los
// datos reales de cada ítem (campos lat/lng cargados desde el panel admin).
const moduleConfig = {
  destinos: {
    label: "Destinos",
    singular: "Destino",
    color: "#0ea5e9",
    path: "/explorar?tipo=destinos",
  },
  gastronomia: {
    label: "Gastronomia",
    singular: "Restaurante",
    color: "#e8a733",
    path: "/gastronomia",
  },
  hospedajes: {
    label: "Hospedaje",
    singular: "Hospedaje",
    color: "#16a34a",
    path: "/hospedaje",
  },
  eventos: {
    label: "Eventos",
    singular: "Evento",
    color: "#dc2626",
    path: "/eventos",
  },
  actividades: {
    label: "Actividades",
    singular: "Actividad",
    color: "#0891b2",
    path: "/actividades",
  },
  floraFauna: {
    label: "Naturaleza",
    singular: "Registro natural",
    color: "#65a30d",
    path: "/flora-fauna",
  },
  cooperativas: {
    label: "Transporte",
    singular: "Cooperativa",
    color: "#6d28d9",
    path: "/transporte",
  },
  paquetes: {
    label: "Paquetes",
    singular: "Paquete",
    color: "#9333ea",
    path: "/explorar?tipo=paquetes",
  },
};

function isArchipelagoCoordinate(lat, lng) {
  const [[south, west], [north, east]] = MAP_BOUNDS;
  return lat >= south && lat <= north && lng >= west && lng <= east;
}

/** Devuelve coordenadas reales válidas del ítem o null si no las tiene. */
function getCoordinate(item) {
  const lat = Number(item.lat ?? item.latitude);
  const lng = Number(item.lng ?? item.longitude);

  if (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    isArchipelagoCoordinate(lat, lng)
  ) {
    return { lat, lng };
  }

  return null;
}

function getImage(item) {
  return (
    item.thumbnail ||
    item.image ||
    item.imagen ||
    item.heroImage ||
    item.url_archivo ||
    item.url ||
    ""
  );
}

function getTitle(item, fallback) {
  return (
    item.title ||
    item.nombre ||
    item.nombre_local ||
    item.nombre_especie ||
    item.cooperativa ||
    item.titulo ||
    fallback
  );
}

function getCategory(item, config) {
  return item.category || item.categoria || item.tipo || config.singular;
}

function getDetail(item, config) {
  return (
    item.location ||
    item.ubicacion ||
    item.lugar ||
    item.zona ||
    item.ruta ||
    item.ruta_hacia_muelle ||
    item.description ||
    item.descripcion ||
    item.servicios ||
    config.label
  );
}

function buildPoints(sourceItems, configKey, t) {
  const baseConfig = moduleConfig[configKey];
  const config = {
    ...baseConfig,
    label: t(`modules.${configKey}.label`),
    singular: t(`modules.${configKey}.singular`),
  };
  if (!Array.isArray(sourceItems)) {
    return [];
  }

  return sourceItems
    .filter((item) => item && item.active !== false && item.activo !== false)
    .map((item, index) => {
      const coordinates = getCoordinate(item);
      if (!coordinates) {
        return null;
      }

      return {
        id: `${configKey}-${item.id || index}`,
        title: getTitle(item, t("detail.touristContent")),
        category: getCategory(item, config),
        detail: getDetail(item, config),
        image: getImage(item),
        label: config.label,
        path: config.path,
        color: config.color,
        typeKey: configKey,
        isla: item.island || item.isla || null,
        lat: coordinates.lat,
        lng: coordinates.lng,
      };
    })
    .filter(Boolean);
}

function getPopupOffset(point) {
  const isRightSide = point.lng > MAP_CENTER[1];
  return isRightSide ? [-150, 115] : [150, 115];
}

// Límites [[sur,oeste],[norte,este]] que contienen todos los puntos dados.
function boundsForPoints(points) {
  if (!points.length) return null;
  const lats = points.map((point) => point.lat);
  const lngs = points.map((point) => point.lng);
  return [
    [Math.min(...lats), Math.min(...lngs)],
    [Math.max(...lats), Math.max(...lngs)],
  ];
}

// Controlador imperativo: vuela el mapa hacia los límites indicados.
function MapFocusController({ focus }) {
  const map = useMap();
  useEffect(() => {
    if (!focus?.bounds) return;
    map.flyToBounds(focus.bounds, {
      padding: [48, 48],
      maxZoom: 16,
      duration: 0.9,
    });
  }, [focus, map]);
  return null;
}

export default function MapaGeoreferencial() {
  const { locale, t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTypes, setActiveTypes] = useState(() =>
    Object.keys(moduleConfig),
  );
  const [activeIsland, setActiveIsland] = useState(null);
  const [focus, setFocus] = useState(null);
  const {
    actividades,
    cooperativas,
    destinos,
    eventos,
    floraFauna,
    gastronomia,
    hospedajes,
    paquetes,
  } = useContent();

  const mapPoints = useMemo(
    () => [
      ...buildPoints(destinos, "destinos", t),
      ...buildPoints(gastronomia, "gastronomia", t),
      ...buildPoints(hospedajes, "hospedajes", t),
      ...buildPoints(eventos, "eventos", t),
      ...buildPoints(actividades, "actividades", t),
      ...buildPoints(floraFauna, "floraFauna", t),
      ...buildPoints(cooperativas, "cooperativas", t),
      ...buildPoints(paquetes, "paquetes", t),
    ],
    [
      actividades,
      cooperativas,
      destinos,
      eventos,
      floraFauna,
      gastronomia,
      hospedajes,
      paquetes,
      t,
    ],
  );
  // Islas presentes entre los puntos georreferenciados, con sus lugares.
  const islands = useMemo(() => {
    const groups = new Map();
    for (const point of mapPoints) {
      if (!point.isla) continue;
      if (!groups.has(point.isla)) groups.set(point.isla, []);
      groups.get(point.isla).push(point);
    }
    return Array.from(groups, ([name, points]) => ({
      name,
      count: points.length,
      bounds: boundsForPoints(points),
    })).sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [locale, mapPoints]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredMapPoints = useMemo(
    () =>
      mapPoints.filter((point) => {
        const matchesType = activeTypes.includes(point.typeKey);
        const matchesIsland = !activeIsland || point.isla === activeIsland;
        const searchableText = [
          point.title,
          point.category,
          point.detail,
          point.label,
          point.isla,
        ]
          .join(" ")
          .toLowerCase();

        return (
          matchesType &&
          matchesIsland &&
          (!normalizedSearch || searchableText.includes(normalizedSearch))
        );
      }),
    [activeIsland, activeTypes, mapPoints, normalizedSearch],
  );

  // Selecciona una isla: filtra sus lugares y vuela el mapa hacia ella.
  // Al volver a pulsarla, regresa a la vista de todo el archipiélago.
  const selectIsland = (island) => {
    if (activeIsland === island.name) {
      setActiveIsland(null);
      const allBounds = boundsForPoints(mapPoints);
      if (allBounds) setFocus({ bounds: allBounds, key: "todo" });
      return;
    }
    setActiveIsland(island.name);
    if (island.bounds) setFocus({ bounds: island.bounds, key: island.name });
  };

  const showAllIslands = () => {
    setActiveIsland(null);
    const allBounds = boundsForPoints(mapPoints);
    if (allBounds) setFocus({ bounds: allBounds, key: "todo" });
  };

  const toggleType = (typeKey) => {
    setActiveTypes((currentTypes) => {
      if (currentTypes.includes(typeKey)) {
        return currentTypes.length === 1
          ? currentTypes
          : currentTypes.filter((key) => key !== typeKey);
      }

      return [...currentTypes, typeKey];
    });
  };

  return (
    <section className="geo-map-section" id="mapa-georeferencial">
      <div className="container">
        <div className="section-header reveal">
          <h2 className="section-title">{t("map.titleStart")} <span className="accent">{t("map.titleAccent")}</span></h2>
          <p className="section-subtitle">{t("map.subtitle")}</p>
        </div>
      </div>

      <div className="container">
        <div className="geo-map-filters" aria-label={t("map.filtersAria")}>
          <label className="geo-map-search">
            <FaSearch className="inline-icon" aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={t("map.searchPlaceholder")}
              aria-label={t("map.searchAria")}
            />
          </label>
          <div className="geo-map-filter-chips" aria-label={t("map.categoriesAria")}>
            {Object.entries(moduleConfig).map(([key, config]) => (
              <button
                type="button"
                key={key}
                className={activeTypes.includes(key) ? "is-active" : ""}
                onClick={() => toggleType(key)}
                aria-pressed={activeTypes.includes(key)}
              >
                <span style={{ background: config.color }} />
                {t(`modules.${key}.label`)}
              </button>
            ))}
          </div>
        </div>

        {islands.length > 0 && (
          <div className="geo-map-islands" aria-label={t("map.islandsAria")}>
            <span className="geo-map-islands-label">
              <FaLayerGroup className="inline-icon" aria-hidden="true" />
              {t("map.exploreIsland")}
            </span>
            <div className="geo-map-island-chips">
              <button
                type="button"
                className={`geo-map-island-chip ${activeIsland ? "" : "is-active"}`}
                onClick={showAllIslands}
                aria-pressed={!activeIsland}
              >
                {t("map.allArchipelago")}
              </button>
              {islands.map((island) => (
                <button
                  type="button"
                  key={island.name}
                  className={`geo-map-island-chip ${activeIsland === island.name ? "is-active" : ""}`}
                  onClick={() => selectIsland(island)}
                  aria-pressed={activeIsland === island.name}
                >
                  {island.name}
                  <span className="geo-map-island-count">{island.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="geo-map-fullbleed reveal">
        {mapPoints.length === 0 && (
          <div className="geo-map-empty" role="status">
            <FaMapMarkedAlt aria-hidden="true" />
            <p>{t("map.empty")}</p>
          </div>
        )}
        <MapContainer
          center={MAP_CENTER}
          zoom={MAP_INITIAL_ZOOM}
          minZoom={MAP_MIN_ZOOM}
          maxZoom={MAP_MAX_ZOOM}
          maxBounds={MAP_BOUNDS}
          maxBoundsViscosity={0.55}
          scrollWheelZoom
          className="home-tourism-map"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapFocusController focus={focus} />

          {filteredMapPoints.map((point) => (
            <CircleMarker
              key={point.id}
              center={[point.lat, point.lng]}
              radius={7}
              pathOptions={{
                color: "#ffffff",
                fillColor: point.color,
                fillOpacity: 0.9,
                opacity: 1,
                weight: 2,
              }}
            >
              <Tooltip
                permanent
                direction="top"
                offset={[0, -10]}
                className="geo-map-name-bubble"
              >
                {point.title}
              </Tooltip>
              <Popup
                minWidth={240}
                maxWidth={270}
                offset={getPopupOffset(point)}
                autoPan
                keepInView
                autoPanPadding={[36, 36]}
              >
                <article className="geo-popup">
                  <ContentImage
                    src={point.image}
                    card={point.card}
                    thumbnail={point.thumbnail}
                    small={point.small}
                    sizes="320px"
                    alt={point.title}
                  />
                  <div className="geo-popup-body">
                    <span className="geo-popup-chip">{point.label}</span>
                    <h3>{point.title}</h3>
                    <p className="geo-popup-category">{point.category}</p>
                    <p>{point.detail}</p>
                    <Link className="geo-popup-link" to={point.path}>
                      {t("map.viewModule")}
                      <FaArrowRight
                        className="inline-icon"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </article>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </section>
  );
}
