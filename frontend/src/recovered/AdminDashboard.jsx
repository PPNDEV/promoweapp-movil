// Recuperado de AdminDashboard-B00NPthM.js; ver RECOVERY.md.
import AdminTable from "../components/AdminTable.jsx";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  A as Icon_A,
  L as Icon_L,
  M as Icon_M,
  N as Icon_N,
  R as Icon_R,
  T as Icon_T,
  a as Icon_a,
  b as Icon_b,
  c as Icon_c,
  dt as Icon_dt,
  k as Icon_k,
  nt as Icon_nt,
  pt as Icon_pt,
  s as Icon_s,
  u as Icon_u,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { subscribeVisitMetrics, useContent } from "./App.jsx";
import {
  Ht as b,
  K as x,
  et as S,
} from "../vendor/firebase-firestore-OkXnRsx0.js";
import "../vendor/index.esm-CNPPGjUx.js";
import { db as C } from "./firestore.jsx";
import { publishedCatalogSummary, validEventDate, eventDateLabel, eventTitle } from "../lib/dashboardContent.js";
var w = e(loadReact(), 1),
  T = loadJsxRuntime();
var D = {
  "tone-ocean": `#0a7ea4`,
  "tone-orange": `#f97316`,
  "tone-emerald": `#10b981`,
  "tone-orange-dark": `#ea580c`,
  "tone-green": `#059669`,
  "tone-lime": `#65a30d`,
  "tone-purple": `#7c3aed`,
  "tone-blue": `#2563eb`,
};
function AdminDashboard({
  onNavigateSection: e = () => {},
  canEditContent: t = !0,
  canManageUsers: n = !1,
  recentSectionKeys: O = [],
}) {
  let {
      heroSlides: k,
      eventos: A,
      galeria: j,
      gastronomia: M,
      hospedajes: N,
      floraFauna: P,
      actividades: F,
      cooperativas: I,
      destinos = [],
      comoLlegar = [],
      paquetes = [],
      blog = [],
      allContent = [],
    } = useContent(),
    [L, R] = (0, w.useState)({
      totalPageViews: 0,
      totalSessions: 0,
      routes: [],
    }),
    [z, B] = (0, w.useState)(0);
  ((0, w.useEffect)(() => {
    if (!n) return;
    let e = x(
      S(b(C, `solicitudes_negocios`)),
      (e) => {
        B(e.size);
      },
      (e) => {
        (console.warn(`No se pudo cargar solicitudes:`, e.message), B(0));
      },
    );
    return () => {
      try {
        e();
      } catch (e) {
        console.warn(`Error al limpiar suscripción de solicitudes:`, e);
      }
    };
  }, [n]),
    (0, w.useEffect)(() => {
      let e = subscribeVisitMetrics(
        (e) => R(e),
        () => {
          R({
            totalPageViews: 0,
            totalSessions: 0,
            routes: [],
          });
        },
      );
      return () => {
        try {
          e();
        } catch (e) {
          console.warn(`Error al limpiar suscripción de visitas:`, e);
        }
      };
    }, []));
  let catalogSummary = publishedCatalogSummary(allContent),
    V = catalogSummary.total,
    H = [
      {
        label: `Vistas totales`,
        hint: `Tráfico`,
        value: L.totalPageViews,
        icon: Icon_T,
        grad: `kpi-teal`,
      },
      {
        label: `Sesiones`,
        hint: `Visitantes`,
        value: L.totalSessions,
        icon: Icon_dt,
        grad: `kpi-blue`,
      },
      {
        label: `Contenido publicado`,
        hint: `Catálogo público`,
        value: V,
        icon: Icon_L,
        grad: `kpi-violet`,
      },
      {
        label: `Solicitudes`,
        hint: `Por revisar`,
        value: z,
        icon: Icon_N,
        grad: `kpi-gold`,
      },
    ],
    U = [
      {
        label: `Actividades`,
        value: catalogSummary.byType.actividades || 0,
        tone: `tone-orange`,
      },
      {
        label: `Eventos`,
        value: catalogSummary.byType.eventos || 0,
        tone: `tone-emerald`,
      },
      {
        label: `Gastronomía`,
        value: catalogSummary.byType.gastronomia || 0,
        tone: `tone-orange-dark`,
      },
      {
        label: `Hospedajes`,
        value: catalogSummary.byType.hospedajes || 0,
        tone: `tone-green`,
      },
      {
        label: `Flora y Fauna`,
        value: catalogSummary.byType.floraFauna || 0,
        tone: `tone-lime`,
      },
      {
        label: `Transporte`,
        value: catalogSummary.byType.cooperativas || 0,
        tone: `tone-purple`,
      },
      {
        label: `Galería`,
        value: catalogSummary.byType.galeria || 0,
        tone: `tone-blue`,
      },
      { label: `Destinos`, value: catalogSummary.byType.destinos || 0, tone: `tone-ocean` },
      { label: `Cómo llegar`, value: catalogSummary.byType.comoLlegar || 0, tone: `tone-orange-dark` },
      { label: `Paquetes`, value: catalogSummary.byType.paquetes || 0, tone: `tone-purple` },
      { label: `Blog`, value: catalogSummary.byType.blog || 0, tone: `tone-green` },
    ],
    W = Math.max(1, ...U.map((e) => e.value)),
    G = U.reduce((e, t) => e + t.value, 0),
    K = 0,
    q = U.filter((e) => e.value > 0).map((e) => {
      let t = D[e.tone] || `#0a7ea4`,
        n = (K / G) * 100;
      K += e.value;
      let r = (K / G) * 100;
      return {
        ...e,
        color: t,
        start: n,
        end: r,
      };
    }),
    J =
      q.length > 0
        ? `conic-gradient(${q.map((e) => `${e.color} ${e.start}% ${e.end}%`).join(`, `)})`
        : `conic-gradient(#e2e8f0 0% 100%)`,
    Y = (0, w.useMemo)(
      () =>
        [...A]
          .filter((e) => e.activo !== !1)
          .sort((e, t) => (validEventDate(e)?.getTime() ?? Infinity) - (validEventDate(t)?.getTime() ?? Infinity))
          .slice(0, 5),
      [A],
    ),
    X = [
      {
        key: `calidad`,
        icon: Icon_L,
        title: `Contenido incompleto`,
        desc: `Encuentra fotografías, datos y traducciones pendientes.`,
        total: null,
        adminOnly: !0,
      },
      {
        key: `historial`,
        icon: Icon_A,
        title: `Historial de publicaciones`,
        desc: `Consulta los cambios y restaura una versión anterior.`,
        total: null,
        adminOnly: !0,
      },
      {
        key: `portada`,
        icon: Icon_M,
        title: `Portada`,
        desc: `Gestiona slides, titulares y botones de bienvenida.`,
        total: k.length,
      },
      {
        key: `actividades`,
        icon: Icon_k,
        title: `Actividades`,
        desc: `Administra actividades turísticas por isla.`,
        total: F.length,
      },
      {
        key: `eventos`,
        icon: Icon_s,
        title: `Eventos`,
        desc: `Controla publicaciones y agenda turística actualizada.`,
        total: A.length,
      },
      {
        key: `gastronomia`,
        icon: Icon_pt,
        title: `Gastronomía`,
        desc: `Gestiona restaurantes, platos típicos y contacto.`,
        total: M.length,
      },
      {
        key: `hospedajes`,
        icon: Icon_a,
        title: `Hospedajes`,
        desc: `Actualiza alojamientos con servicios y ubicación.`,
        total: N.length,
      },
      {
        key: `floraFauna`,
        icon: Icon_R,
        title: `Flora y Fauna`,
        desc: `Publica especies y zonas de biodiversidad.`,
        total: P.length,
      },
      {
        key: `transporte`,
        icon: Icon_nt,
        title: `Transporte fluvial`,
        desc: `Rutas, frecuencias y muelles de embarcacion.`,
        total: I.length,
      },
      {
        key: `galeria`,
        icon: Icon_c,
        title: `Galería`,
        desc: `Actualiza el material visual del sitio principal.`,
        total: j.length,
      },
      { key: `comoLlegar`, icon: Icon_nt, title: `Cómo llegar`, desc: `Actualiza rutas y consejos de viaje.`, total: comoLlegar.length },
      { key: `paquetes`, icon: Icon_L, title: `Paquetes`, desc: `Gestiona paquetes y operadoras.`, total: paquetes.length },
      {
        key: `mensajes`,
        icon: Icon_b,
        title: `Mensajes`,
        desc: `Consulta mensajes enviados por visitantes.`,
        total: null,
        adminOnly: !0,
      },
      {
        key: `encuestas`,
        icon: Icon_u,
        title: `Encuestas`,
        desc: `Puntuaciones y comentarios de satisfacción.`,
        total: null,
        adminOnly: !0,
      },
      {
        key: `solicitudes`,
        icon: Icon_N,
        title: `Solicitudes`,
        desc: `Revisa y aprueba nuevos negocios.`,
        total: z,
        adminOnly: !0,
      },
      {
        key: `usuarios`,
        icon: Icon_dt,
        title: `Usuarios`,
        desc: `Crea usuarios y asigna roles de permisos.`,
        total: +!!n,
        adminOnly: !0,
      },
    ].filter((e) => !e.adminOnly || n),
    Z = O.map((e) => X.find((t) => t.key === e)).filter(Boolean);
  return (
    <div className={`admin-dashboard`}>
      <div className={`admin-kpi-grid`}>
        {H.map((e) => (
          <div key={e.label} className={`admin-kpi-card ${e.grad}`}>
            <div className={`admin-kpi-top`}>
              <span className={`admin-kpi-icon`}>
                <e.icon aria-hidden={`true`} />
              </span>
              <span className={`admin-kpi-hint`}>{e.hint}</span>
            </div>
            <div className={`admin-kpi-value`}>{e.value}</div>
            <div className={`admin-kpi-label`}>{e.label}</div>
          </div>
        ))}
      </div>
      <div className={`admin-dash-grid`}>
        <div className={`admin-table-card`}>
          <div className={`admin-table-header`}>
            <h2>
              <Icon_L className={`inline-icon`} aria-hidden={`true`} />
              {`Contenido por sección`}
            </h2>
            <span className={`admin-chip-soft`}>
              {V}
              {` ítems`}
            </span>
          </div>
          <div className={`admin-bars`}>
            {U.map((e) => (
              <div key={e.label} className={`admin-bar-row ${e.tone}`}>
                <span className={`admin-bar-label`}>{e.label}</span>
                <span className={`admin-bar-track`}>
                  <span
                    className={`admin-bar-fill`}
                    style={{
                      width: `${(e.value / W) * 100}%`,
                    }}
                  />
                </span>
                <span className={`admin-bar-value`}>{e.value}</span>
              </div>
            ))}
          </div>
        </div>
        <div className={`admin-table-card`}>
          <div className={`admin-table-header`}>
            <h2>
              <Icon_u className={`inline-icon`} aria-hidden={`true`} />
              {`Composición`}
            </h2>
          </div>
          <div className={`admin-donut-wrap`}>
            <div
              className={`admin-donut`}
              style={{
                background: J,
              }}
              role={`img`}
              aria-label={`Composición del contenido: ${G} ítems en total`}
            >
              <div className={`admin-donut-hole`}>
                <strong>{G}</strong>
                <span>{`ítems`}</span>
              </div>
            </div>
            <ul className={`admin-donut-legend`}>
              {q.length === 0 && (
                <li
                  className={`admin-donut-empty`}
                >{`Aún no hay contenido.`}</li>
              )}
              {q.map((e) => (
                <li key={e.label}>
                  <span
                    className={`admin-donut-dot`}
                    style={{
                      background: e.color,
                    }}
                  />
                  {e.label}
                  <strong>{e.value}</strong>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className={`admin-dash-grid`}>
        <div className={`admin-table-card admin-events-overview-card`}>
          <div className={`admin-table-header`}>
            <h2>
              <Icon_s className={`inline-icon`} aria-hidden={`true`} />
              {`Eventos y cultura publicados`}
            </h2>
          </div>
          <AdminTable label="Eventos y cultura publicados" labels={["Evento", "Fecha", "Lugar", "Tipo"]}>
            <thead>
              <tr>
                <th>{`Evento`}</th>
                <th>{`Fecha`}</th>
                <th>{`Lugar`}</th>
                <th>{`Tipo`}</th>
              </tr>
            </thead>
            <tbody>
              {Y.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                  >{`No hay eventos publicados para mostrar.`}</td>
                </tr>
              )}
              {Y.map((e) => (
                <tr key={e.id}>
                  <td>
                    <strong>{eventTitle(e)}</strong>
                  </td>
                  <td>
                    {eventDateLabel(e)}
                  </td>
                  <td>{e.lugar || e.location || e.island || e.isla || `—`}</td>
                  <td>{e.tipo || e.category || e.categoria || `General`}</td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </div>
        <div className={`admin-table-card`}>
          <div
            className={`admin-table-header`}
            style={{
              display: `flex`,
              justifyContent: `space-between`,
              alignItems: `center`,
              flexWrap: `wrap`,
              gap: `1rem`,
            }}
          >
            <h2>
              <Icon_A className={`inline-icon`} aria-hidden={`true`} />
              {`Accesos rápidos`}
            </h2>
          </div>
          {!t && (
            <div
              className={`admin-readonly-note`}
            >{`Tu rol actual es visualizador: puedes consultar, pero no editar.`}</div>
          )}
          <div className={`admin-module-grid`}>
            {Z.length === 0 && (
              <div
                className={`admin-module-empty`}
              >{`Aún no hay secciones visitadas recientemente. Abre cualquier módulo del menú para verlo aquí.`}</div>
            )}
            {Z.map((t) => (
              <article
                key={t.key}
                className={`admin-module-card`}
                role={`button`}
                tabIndex={0}
                onClick={() => e(t.key)}
                onKeyDown={(n) => {
                  (n.key === `Enter` || n.key === ` `) &&
                    (n.preventDefault(), e(t.key));
                }}
                aria-label={`Abrir ${t.title}`}
              >
                <div className={`admin-module-title`}>
                  <span>
                    <t.icon aria-hidden={`true`} />
                  </span>
                  <h3>{t.title}</h3>
                </div>
                <p>{t.desc}</p>
                {t.total !== null && (
                  <div className={`admin-module-total`}>
                    {t.total}
                    {` items`}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
export { AdminDashboard as default };
