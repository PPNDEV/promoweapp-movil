import {
  CircleMarker,
  MapContainer,
  TileLayer,
  useMapEvents,
} from "react-leaflet";
import { FaMapMarkerAlt, FaTimes } from "react-icons/fa";
import "leaflet/dist/leaflet.css";

// Centro y límites del Archipiélago de Jambelí (mismos que el mapa público).
const DEFAULT_CENTER = [-3.255, -80.118];
const MAP_BOUNDS = [
  [-3.46, -80.56],
  [-3.08, -79.98],
];

function roundCoord(value) {
  return Number(value).toFixed(6);
}

// Captura los clics en el mapa y coloca/mueve el punto.
function ClickCapture({ onPick, disabled }) {
  useMapEvents({
    click(event) {
      if (disabled) return;
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

/**
 * Campo de ubicación con mapa: en vez de escribir latitud/longitud a mano,
 * el editor hace clic sobre el mapa y el punto queda georreferenciado.
 * Sigue permitiendo el ajuste manual de los valores.
 */
export default function AdminMapField({
  label = "Ubicación en el mapa",
  lat,
  lng,
  onChange,
  disabled = false,
}) {
  const latNum = Number(lat);
  const lngNum = Number(lng);
  const hasPoint =
    lat !== "" &&
    lng !== "" &&
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum);

  const center = hasPoint ? [latNum, lngNum] : DEFAULT_CENTER;

  const handlePick = (nextLat, nextLng) => {
    onChange(roundCoord(nextLat), roundCoord(nextLng));
  };

  return (
    <div className="admin-map-field">
      <div className="admin-map-field-head">
        <label>{label}</label>
        {hasPoint && !disabled && (
          <button
            type="button"
            className="admin-map-clear"
            onClick={() => onChange("", "")}
          >
            <FaTimes aria-hidden="true" /> Quitar punto
          </button>
        )}
      </div>
      <p className="admin-map-hint">
        Haz clic en el mapa para ubicar el lugar. Arrastra para desplazarte y usa
        la rueda para acercar. También puedes ajustar los valores manualmente.
      </p>

      <div className="admin-map-canvas">
        <MapContainer
          center={center}
          zoom={hasPoint ? 15 : 12}
          maxBounds={MAP_BOUNDS}
          maxBoundsViscosity={0.5}
          scrollWheelZoom
          className="admin-map-leaflet"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickCapture onPick={handlePick} disabled={disabled} />
          {hasPoint && (
            <CircleMarker
              center={[latNum, lngNum]}
              radius={9}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#0a7ea4",
                fillOpacity: 0.95,
                opacity: 1,
                weight: 3,
              }}
            />
          )}
        </MapContainer>
        {!hasPoint && (
          <div className="admin-map-placeholder" aria-hidden="true">
            <FaMapMarkerAlt />
            <span>Sin ubicación — haz clic para colocar el punto</span>
          </div>
        )}
      </div>

      <div className="admin-map-coords">
        <label>
          <span>Latitud</span>
          <input
            type="text"
            inputMode="decimal"
            value={lat ?? ""}
            onChange={(event) => onChange(event.target.value, lng ?? "")}
            placeholder="-3.266700"
            disabled={disabled}
          />
        </label>
        <label>
          <span>Longitud</span>
          <input
            type="text"
            inputMode="decimal"
            value={lng ?? ""}
            onChange={(event) => onChange(lat ?? "", event.target.value)}
            placeholder="-80.083300"
            disabled={disabled}
          />
        </label>
      </div>
    </div>
  );
}
