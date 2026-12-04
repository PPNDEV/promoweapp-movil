// Recuperado de AdminResenas-DhO_xDvI.js; ver RECOVERY.md.
import AdminTable from "../components/AdminTable.jsx";
import { DecisionDialog } from "./AdminModeracion.jsx";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  ct as Icon_ct,
  d as Icon_d,
  g as Icon_g,
  it as Icon_it,
  lt as Icon_lt,
  ot as Icon_ot,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import {
  Ht as l,
  L as u,
  V as d,
  X as f,
  et as p,
} from "../vendor/firebase-firestore-OkXnRsx0.js";
import "../vendor/index.esm-CNPPGjUx.js";
import { i as m } from "../vendor/firebase-functions-CkBZpTK1.js";
import "../vendor/index.esm-CJC8GbWi.js";
import { db as h } from "./firestore.jsx";
import { n as g } from "./firebaseFunctions.jsx";
var _ = e(loadReact(), 1),
  v = loadJsxRuntime(),
  y = 80;
function Component_b({ value: e }) {
  return (
    <span className={`star-rating`}>
      {[1, 2, 3, 4, 5].map((t) => (
        <Icon_it
          key={t}
          className={`star-rating-icon ${t <= e ? `is-active` : ``}`}
          aria-hidden={`true`}
        />
      ))}
    </span>
  );
}
function x(e) {
  return e
    ? e.toLocaleDateString(`es-EC`, {
        day: `numeric`,
        month: `short`,
        year: `numeric`,
        hour: `2-digit`,
        minute: `2-digit`,
      })
    : `-`;
}
function AdminResenas({
  canModerate: e = !1,
  onLivePreviewChange: t = () => {},
  onDirtyChange: n = () => {},
}) {
  let [o, S] = (0, _.useState)([]),
    [decision, setDecision] = (0, _.useState)(null),
    [decisionBusy, setDecisionBusy] = (0, _.useState)(false),
    decisionInFlight = (0, _.useRef)(false),
    [C, w] = (0, _.useState)(!0),
    [T, E] = (0, _.useState)(`todas`),
    [loadError, setLoadError] = (0, _.useState)(``),
    D = (0, _.useCallback)(
      async () =>
        (
          await u(p(l(h, `resenas_turisticas`), f(`fecha`, `desc`), d(y)))
        ).docs.map((e) => {
          let t = e.data();
          return {
            ...t,
            id: e.id,
            fecha: t.fecha?.toDate?.() || null,
          };
        }),
      [],
    ),
    O = (0, _.useCallback)(async () => {
      w(!0);
      setLoadError(``);
      try {
        S(await D());
      } catch {
        setLoadError(`No se pudieron cargar las reseñas. Verifica tus permisos y pulsa Actualizar para volver a intentar.`);
      } finally {
        w(!1);
      }
    }, [D]);
  ((0, _.useEffect)(() => {
    let e = !0;
    return (
      D()
        .then((t) => {
          e && S(t);
        })
        .catch(() => {
          e && setLoadError(`No se pudieron cargar las reseñas. Verifica tus permisos y pulsa Actualizar para volver a intentar.`);
        })
        .finally(() => {
          e && w(!1);
        }),
      () => {
        e = !1;
      }
    );
  }, [D]),
    (0, _.useEffect)(
      () => () => {
        (n(!1), t(null));
      },
      [n, t],
    ));
  let k = async (e, t, reason) => {
      if (decisionInFlight.current) return false;
      decisionInFlight.current = true; setDecisionBusy(true); setLoadError("");
      try {
        (await m(
          g,
          `adminUpdateReviewStatus`,
        )({
          id: e,
          estado: t,
          expectedEstado: o.find(row => row.id === e)?.estado || "pendiente",
          ...(reason ? { reason } : {}),
        }),
          S((n) =>
            n.map((n) =>
              n.id === e
                ? {
                    ...n,
                    estado: t,
                  }
                : n,
            ),
          ));
        return true;
      } catch (e) {
        setLoadError(e?.message || `No se pudo actualizar la reseña. Verifica tus permisos y vuelve a intentar.`);
        return false;
      } finally {
        decisionInFlight.current = false; setDecisionBusy(false);
      }
    },
    A = async (e) => {
      if (confirm(`Eliminar esta resena?`))
        try {
          (await m(
            g,
            `adminDeleteReview`,
          )({
            id: e,
          }),
            S((t) => t.filter((t) => t.id !== e)));
        } catch (e) {
          (console.error(`No se pudo eliminar la reseña:`, e),
            alert(
              e?.message ||
                `No se pudo eliminar la reseña. Verifica tus permisos.`,
            ));
        }
    },
    j = (e) => e.estado || `pendiente`,
    M = {
      todas: o.length,
      pendiente: o.filter((e) => j(e) === `pendiente`).length,
      aprobada: o.filter((e) => j(e) === `aprobada`).length,
      rechazada: o.filter((e) => j(e) === `rechazada`).length,
    },
    N = [
      {
        key: `todas`,
        label: `Todas`,
        count: M.todas,
      },
      {
        key: `pendiente`,
        label: `Pendientes`,
        count: M.pendiente,
      },
      {
        key: `aprobada`,
        label: `Aprobadas`,
        count: M.aprobada,
      },
      {
        key: `rechazada`,
        label: `Rechazadas`,
        count: M.rechazada,
      },
    ],
    P = T === `todas` ? o : o.filter((e) => j(e) === T);
  return (
    <div>
      <div className={`admin-table-card`}>
        <div className={`admin-table-header`}>
          <h2>
            <Icon_g className={`inline-icon`} aria-hidden={`true`} />
            {`Reseñas turisticas (`}
            {M.todas}
            {`)`}
          </h2>
          <button
            type={`button`}
            className={`btn btn-outline`}
            onClick={O}
            disabled={C}
          >
            <Icon_ot className={`inline-icon`} aria-hidden={`true`} />
            {`Actualizar`}
          </button>
        </div>
        {loadError && <div className={`admin-alert admin-alert-error`} role={`alert`}>{loadError}</div>}
        {!e && (
          <div
            className={`admin-readonly-note`}
          >{`Modo consulta: puedes revisar las reseñas, pero solo un administrador puede aprobarlas, rechazarlas o eliminarlas.`}</div>
        )}
        <div className={`admin-filter-bar`}>
          {N.map((e) => (
            <button
              key={e.key}
              type={`button`}
              className={`admin-filter-chip ${T === e.key ? `is-active` : ``}`}
              onClick={() => E(e.key)}
            >
              {e.label}
              <span className={`admin-filter-count`}>{e.count}</span>
            </button>
          ))}
        </div>
        {C ? (
          <div className={`admin-loading-state`}>{`Cargando reseñas...`}</div>
        ) : loadError && o.length === 0 ? null : o.length === 0 ? (
          <div
            className={`admin-loading-state`}
          >{`No hay reseñas registradas.`}</div>
        ) : P.length === 0 ? (
          <div
            className={`admin-loading-state`}
          >{`No hay reseñas con el estado seleccionado.`}</div>
        ) : (
          <AdminTable label="Reseñas de visitantes" labels={["Estado", "Calificación", "Lugar", "Opinión", "Visitante", "Cédula", "Fecha", e && "Acciones"]}>
            <thead>
              <tr>
                <th>{`Estado`}</th>
                <th>{`Calificacion`}</th>
                <th>{`Lugar`}</th>
                <th>{`Opinion`}</th>
                <th>{`Visitante`}</th>
                <th>{`Cedula`}</th>
                <th>{`Fecha`}</th>
                {e && <th>{`Acciones`}</th>}
              </tr>
            </thead>
            <tbody>
              {P.map((t) => (
                <tr key={t.id}>
                  <td>
                    <span className={`admin-status-pill ${j(t)}`}>{j(t)}</span>
                  </td>
                  <td>
                    <Component_b value={t.calificacion || 0} />
                  </td>
                  <td>
                    <strong>{t.objetivoNombre}</strong>
                    <div className={`admin-comment-empty`}>
                      {t.isla || `Santa Rosa`}
                    </div>
                  </td>
                  <td className={`admin-comment-cell`}>{t.opinion}</td>
                  <td>{t.nombre}</td>
                  <td>{t.cedula || `-`}</td>
                  <td>{x(t.fecha)}</td>
                  {e && (
                    <td>
                      <div className={`admin-actions-inline`}>
                        <button
                          className={`action-btn edit-btn`}
                          onClick={() => k(t.id, `aprobada`)}
                          disabled={decisionBusy}
                          title={`Aprobar`}
                        >
                          <Icon_d
                            className={`inline-icon`}
                            aria-hidden={`true`}
                          />
                        </button>
                        <button
                          className={`action-btn reject-btn`}
                          onClick={() => setDecision(t)}
                          disabled={decisionBusy}
                          title={`Rechazar`}
                        >
                          <Icon_ct
                            className={`inline-icon`}
                            aria-hidden={`true`}
                          />
                        </button>
                        <button
                          className={`action-btn del-btn`}
                          onClick={() => A(t.id)}
                          title={`Eliminar`}
                        >
                          <Icon_lt
                            className={`inline-icon`}
                            aria-hidden={`true`}
                          />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </div>
      {decision && <DecisionDialog isReview entry={{ id: decision.id, data: { nombre: decision.objetivoNombre || "Reseña", descripcion: decision.opinion } }} action="reject" busy={decisionBusy} onCancel={() => { if (!decisionBusy) setDecision(null); }} onConfirm={async reason => { if (await k(decision.id, "rechazada", reason)) setDecision(null); }} />}
    </div>
  );
}
export { AdminResenas as default };
