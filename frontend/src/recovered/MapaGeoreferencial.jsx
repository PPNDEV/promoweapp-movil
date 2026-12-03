// Recuperado de MapaGeoreferencial-D4mQvVdm.js; ver RECOVERY.md.
import "../styles/leaflet.css";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  r as Link,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  L as Icon_L,
  V as Icon_V,
  r as Icon_r,
  tt as Icon_tt,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useContent, useLanguage, contentHref } from "./App.jsx";
import { browserPosition } from "../lib/browserLocation.js";
import { t as Component_u } from "./ContentImage.jsx";
import {
  c as d,
  i as f,
  n as Component_p,
  o as m,
  r as Component_h,
  s as g,
  t as _,
} from "../vendor/leaflet-ztFK6bhU.js";
var v = d(),
  y = e(loadReact(), 1),
  Component_b = m(
    function (e, t) {
      return g(new v.Popup(e, t.overlayContainer), t);
    },
    function (e, t, { position: n }, r) {
      (0, y.useEffect)(
        function () {
          let { instance: i } = e;
          function a(e) {
            e.popup === i && (i.update(), r(!0));
          }
          function o(e) {
            e.popup === i && r(!1);
          }
          return (
            t.map.on({
              popupopen: a,
              popupclose: o,
            }),
            t.overlayContainer == null
              ? (n != null && i.setLatLng(n), i.openOn(t.map))
              : t.overlayContainer.bindPopup(i),
            function () {
              (t.map.off({
                popupopen: a,
                popupclose: o,
              }),
                t.overlayContainer?.unbindPopup(),
                t.map.removeLayer(i));
            }
          );
        },
        [e, t, r, n],
      );
    },
  ),
  Component_x = m(
    function (e, t) {
      return g(new v.Tooltip(e, t.overlayContainer), t);
    },
    function (e, t, { position: n }, r) {
      (0, y.useEffect)(
        function () {
          let i = t.overlayContainer;
          if (i == null) return;
          let { instance: a } = e,
            o = (e) => {
              e.tooltip === a &&
                (n != null && a.setLatLng(n), a.update(), r(!0));
            },
            s = (e) => {
              e.tooltip === a && r(!1);
            };
          return (
            i.on({
              tooltipopen: o,
              tooltipclose: s,
            }),
            i.bindTooltip(a),
            function () {
              (i.off({
                tooltipopen: o,
                tooltipclose: s,
              }),
                i._map != null && i.unbindTooltip());
            }
          );
        },
        [e, t, r, n],
      );
    },
  ),
  S = loadJsxRuntime(),
  C = [-3.255, -80.118],
  w = [
    [-3.46, -80.56],
    [-3.08, -79.98],
  ],
  T = 13,
  E = 10,
  D = 18,
  O = {
    destinos: {
      label: `Destinos`,
      singular: `Destino`,
      color: `#0ea5e9`,
      path: `/explorar?tipo=destinos`,
    },
    gastronomia: {
      label: `Gastronomia`,
      singular: `Restaurante`,
      color: `#e8a733`,
      path: `/gastronomia`,
    },
    hospedajes: {
      label: `Hospedaje`,
      singular: `Hospedaje`,
      color: `#16a34a`,
      path: `/hospedaje`,
    },
    eventos: {
      label: `Eventos`,
      singular: `Evento`,
      color: `#dc2626`,
      path: `/eventos`,
    },
    actividades: {
      label: `Actividades`,
      singular: `Actividad`,
      color: `#0891b2`,
      path: `/actividades`,
    },
    floraFauna: {
      label: `Naturaleza`,
      singular: `Registro natural`,
      color: `#65a30d`,
      path: `/flora-fauna`,
    },
    cooperativas: {
      label: `Transporte`,
      singular: `Cooperativa`,
      color: `#6d28d9`,
      path: `/transporte`,
    },
    paquetes: {
      label: `Paquetes`,
      singular: `Paquete`,
      color: `#9333ea`,
      path: `/explorar?tipo=paquetes`,
    },
  };
function k(e, t) {
  let [[n, r], [i, a]] = w;
  return e >= n && e <= i && t >= r && t <= a;
}
function A(e) {
  let t = Number(e.lat ?? e.latitude),
    n = Number(e.lng ?? e.longitude);
  return Number.isFinite(t) && Number.isFinite(n) && k(t, n)
    ? {
        lat: t,
        lng: n,
      }
    : null;
}
function j(e) {
  return (
    e.thumbnail ||
    e.image ||
    e.imagen ||
    e.heroImage ||
    e.url_archivo ||
    e.url ||
    ``
  );
}
function M(e, t) {
  return (
    e.title ||
    e.nombre ||
    e.nombre_local ||
    e.nombre_especie ||
    e.cooperativa ||
    e.titulo ||
    t
  );
}
function N(e, t) {
  return e.category || e.categoria || e.tipo || t.singular;
}
function P(e, t) {
  return (
    e.location ||
    e.ubicacion ||
    e.lugar ||
    e.zona ||
    e.ruta ||
    e.ruta_hacia_muelle ||
    e.description ||
    e.descripcion ||
    e.servicios ||
    t.label
  );
}
function F(e, t, n) {
  let r = {
    ...O[t],
    label: n(`modules.${t}.label`),
    singular: n(`modules.${t}.singular`),
  };
  return Array.isArray(e)
    ? e
        .filter((e) => e && e.active !== !1 && e.activo !== !1)
        .map((e, i) => {
          let a = A(e);
          return a
            ? {
                id: `${t}-${e.id || i}`,
                title: M(e, n(`detail.touristContent`)),
                category: N(e, r),
                detail: P(e, r),
                image: j(e),
                label: r.label,
                path: contentHref(({ hospedajes: "hospedaje", cooperativas: "transporte", floraFauna: "flora-fauna" })[t] || t, e, M(e, n(`detail.touristContent`)), `${t}-${e.origin || "editorial"}`),
                color: r.color,
                typeKey: t,
                isla: e.island || e.isla || null,
                lat: a.lat,
                lng: a.lng,
              }
            : null;
        })
        .filter(Boolean)
    : [];
}
function I(e) {
  return e.lng > C[1] ? [-150, 115] : [150, 115];
}
function L(e) {
  if (!e.length) return null;
  let t = e.map((e) => e.lat),
    n = e.map((e) => e.lng);
  return [
    [Math.min(...t), Math.min(...n)],
    [Math.max(...t), Math.max(...n)],
  ];
}
function R({ focus: e }) {
  let t = f();
  return (
    (0, y.useEffect)(() => {
      e?.bounds &&
        t.flyToBounds(e.bounds, {
          padding: [48, 48],
          maxZoom: 16,
          duration: 0.9,
        });
    }, [e, t]),
    null
  );
}
function CurrentPositionMarker({ position }) {
  const map = f();
  const { language } = useLanguage();
  y.useEffect(() => { if (position) map.flyTo([position.lat, position.lng], 15, { duration: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : .7 }); }, [position, map]);
  return position ? <Component_h center={[position.lat, position.lng]} radius={9} pathOptions={{ color: "#fff", fillColor: "#0369a1", fillOpacity: 1, weight: 3 }}><Component_b><strong>{{ es: "Tu ubicación actual", en: "Your current location", pt: "Sua localização atual" }[language]}</strong><p>{position.lat.toFixed(5)}, {position.lng.toFixed(5)}</p>{position.accuracy !== null && <p>{{ es: "Precisión aproximada", en: "Approximate accuracy", pt: "Precisão aproximada" }[language]}: {Math.ceil(position.accuracy)} m</p>}</Component_b></Component_h> : null;
}
function MapaGeoreferencial() {
  const { language } = useLanguage();
  const locationCopy = ({ es: { locate: "Mi ubicación", loading: "Obteniendo ubicación…", found: "Ubicación actual", privacy: "No se guarda en el servidor." }, en: { locate: "My location", loading: "Finding location…", found: "Current location", privacy: "Not stored on the server.", denied: "Location permission is blocked. Enable location for this site in your browser and try again.", unsupported: "This browser does not support geolocation. You can search the map by place name.", invalid: "The browser returned an invalid location. Please try again.", unavailable: "Your location could not be determined. Check GPS or network access and try again.", timeout: "Location lookup timed out. Select My location to try again." }, pt: { locate: "Minha localização", loading: "Obtendo localização…", found: "Localização atual", privacy: "Não é armazenada no servidor.", denied: "A permissão de localização está bloqueada. Ative a localização para este site no navegador e tente novamente.", unsupported: "Este navegador não oferece geolocalização. Você pode buscar no mapa pelo nome do lugar.", invalid: "O navegador retornou uma localização inválida. Tente novamente.", unavailable: "Não foi possível determinar sua localização. Verifique o GPS ou a conexão e tente novamente.", timeout: "O tempo para obter a localização terminou. Selecione Minha localização para tentar novamente." } })[language];
  const [position, setPosition] = y.useState(null), [locationBusy, setLocationBusy] = y.useState(false), [locationMessage, setLocationMessage] = y.useState("");
  const locate = async () => { if (locationBusy) return; setLocationBusy(true); setLocationMessage(""); try { const result = await browserPosition(); setPosition(result); setLocationMessage(`${locationCopy.found}: ${result.lat.toFixed(5)}, ${result.lng.toFixed(5)}. ${locationCopy.privacy}`); } catch (error) { setLocationMessage(locationCopy[error.code] || error.message); } finally { setLocationBusy(false); } };
  let { locale: e, t } = useLanguage(),
    [r, d] = (0, y.useState)(``),
    [f, m] = (0, y.useState)(() => Object.keys(O)),
    [g, v] = (0, y.useState)(null),
    [k, A] = (0, y.useState)(null),
    {
      actividades: j,
      cooperativas: M,
      destinos: N,
      eventos: P,
      floraFauna: z,
      gastronomia: B,
      hospedajes: V,
      paquetes: H,
    } = useContent(),
    U = (0, y.useMemo)(
      () => [
        ...F(N, `destinos`, t),
        ...F(B, `gastronomia`, t),
        ...F(V, `hospedajes`, t),
        ...F(P, `eventos`, t),
        ...F(j, `actividades`, t),
        ...F(z, `floraFauna`, t),
        ...F(M, `cooperativas`, t),
        ...F(H, `paquetes`, t),
      ],
      [j, M, N, P, z, B, V, H, t],
    ),
    W = (0, y.useMemo)(() => {
      let t = new Map();
      for (let e of U)
        e.isla && (t.has(e.isla) || t.set(e.isla, []), t.get(e.isla).push(e));
      return Array.from(t, ([e, t]) => ({
        name: e,
        count: t.length,
        bounds: L(t),
      })).sort((t, n) => t.name.localeCompare(n.name, e));
    }, [e, U]),
    G = r.trim().toLowerCase(),
    K = (0, y.useMemo)(
      () =>
        U.filter((e) => {
          let t = f.includes(e.typeKey),
            n = !g || e.isla === g,
            r = [e.title, e.category, e.detail, e.label, e.isla]
              .join(` `)
              .toLowerCase();
          return t && n && (!G || r.includes(G));
        }),
      [g, f, U, G],
    ),
    q = (e) => {
      if (g === e.name) {
        v(null);
        let e = L(U);
        e &&
          A({
            bounds: e,
            key: `todo`,
          });
        return;
      }
      (v(e.name),
        e.bounds &&
          A({
            bounds: e.bounds,
            key: e.name,
          }));
    },
    J = () => {
      v(null);
      let e = L(U);
      e &&
        A({
          bounds: e,
          key: `todo`,
        });
    },
    Y = (e) => {
      m((t) =>
        t.includes(e)
          ? t.length === 1
            ? t
            : t.filter((t) => t !== e)
          : [...t, e],
      );
    };
  return (
    <section className={`geo-map-section`} id={`mapa-georeferencial`}>
      <div className={`container`}>
        <div className={`section-header reveal`}>
          <h2 className={`section-title`}>
            {t(`map.titleStart`)}
            {` `}
            <span className={`accent`}>{t(`map.titleAccent`)}</span>
          </h2>
          <p className={`section-subtitle`}>{t(`map.subtitle`)}</p>
        </div>
      </div>
      <div className={`container`}>
        <div className={`geo-map-filters`} aria-label={t(`map.filtersAria`)}>
          <button type="button" className="btn btn-outline" disabled={locationBusy} onClick={locate}>{locationBusy ? locationCopy.loading : locationCopy.locate}</button>
          <label className={`geo-map-search`}>
            <Icon_tt className={`inline-icon`} aria-hidden={`true`} />
            <input
              type={`search`}
              value={r}
              onChange={(e) => d(e.target.value)}
              placeholder={t(`map.searchPlaceholder`)}
              aria-label={t(`map.searchAria`)}
            />
          </label>
          <div
            className={`geo-map-filter-chips`}
            aria-label={t(`map.categoriesAria`)}
          >
            {Object.entries(O).map(([e, n]) => (
              <button
                key={e}
                type={`button`}
                className={f.includes(e) ? `is-active` : ``}
                onClick={() => Y(e)}
                aria-pressed={f.includes(e)}
              >
                <span
                  style={{
                    background: n.color,
                  }}
                />
                {t(`modules.${e}.label`)}
              </button>
            ))}
          </div>
        </div>
        {locationMessage && <p role="status" className="geo-location-status">{locationMessage}</p>}
        {W.length > 0 && (
          <div className={`geo-map-islands`} aria-label={t(`map.islandsAria`)}>
            <span className={`geo-map-islands-label`}>
              <Icon_L className={`inline-icon`} aria-hidden={`true`} />
              {t(`map.exploreIsland`)}
            </span>
            <div className={`geo-map-island-chips`}>
              <button
                type={`button`}
                className={`geo-map-island-chip ${g ? `` : `is-active`}`}
                onClick={J}
                aria-pressed={!g}
              >
                {t(`map.allArchipelago`)}
              </button>
              {W.map((e) => (
                <button
                  key={e.name}
                  type={`button`}
                  className={`geo-map-island-chip ${g === e.name ? `is-active` : ``}`}
                  onClick={() => q(e)}
                  aria-pressed={g === e.name}
                >
                  {e.name}
                  <span className={`geo-map-island-count`}>{e.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className={`geo-map-fullbleed reveal`}>
        {U.length === 0 && (
          <div className={`geo-map-empty`} role={`status`}>
            <Icon_V aria-hidden={`true`} />
            <p>{t(`map.empty`)}</p>
          </div>
        )}
        <Component_p
          center={C}
          zoom={T}
          minZoom={E}
          maxZoom={D}
          maxBounds={position ? undefined : w}
          maxBoundsViscosity={0.55}
          scrollWheelZoom={!0}
          className={`home-tourism-map`}
        >
          <_
            attribution={`© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>`}
            url={`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`}
          />
          <R focus={k} />
          <CurrentPositionMarker position={position} />
          {K.map((e) => (
            <Component_h
              key={e.id}
              center={[e.lat, e.lng]}
              radius={7}
              pathOptions={{
                color: `#ffffff`,
                fillColor: e.color,
                fillOpacity: 0.9,
                opacity: 1,
                weight: 2,
              }}
            >
              <Component_x
                permanent={!0}
                direction={`top`}
                offset={[0, -10]}
                className={`geo-map-name-bubble`}
              >
                {e.title}
              </Component_x>
              <Component_b
                minWidth={240}
                maxWidth={270}
                offset={I(e)}
                autoPan={!0}
                keepInView={!0}
                autoPanPadding={[36, 36]}
              >
                <article className={`geo-popup`}>
                  <Component_u
                    src={e.image}
                    card={e.card}
                    thumbnail={e.thumbnail}
                    small={e.small}
                    sizes={`320px`}
                    alt={e.title}
                  />
                  <div className={`geo-popup-body`}>
                    <span className={`geo-popup-chip`}>{e.label}</span>
                    <h3>{e.title}</h3>
                    <p className={`geo-popup-category`}>{e.category}</p>
                    <p>{e.detail}</p>
                    <Link className={`geo-popup-link`} to={e.path}>
                      {t(`map.viewModule`)}
                      <Icon_r className={`inline-icon`} aria-hidden={`true`} />
                    </Link>
                  </div>
                </article>
              </Component_b>
            </Component_h>
          ))}
        </Component_p>
      </div>
    </section>
  );
}
export { MapaGeoreferencial as default };
