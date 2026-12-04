// Recuperado de AdminMensajes-w2BCy4H4.js; ver RECOVERY.md.
import "../styles/admin-messages.css";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  Q as Icon_Q,
  b as Icon_b,
  lt as Icon_lt,
  ot as Icon_ot,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import {
  Ht as s,
  L as c,
  V as l,
  X as u,
  et as d,
} from "../vendor/firebase-firestore-OkXnRsx0.js";
import "../vendor/index.esm-CNPPGjUx.js";
import { i as f } from "../vendor/firebase-functions-CkBZpTK1.js";
import "../vendor/index.esm-CJC8GbWi.js";
import { db as p } from "./firestore.jsx";
import { n as m } from "./firebaseFunctions.jsx";
var h = e(loadReact(), 1),
  g = loadJsxRuntime(),
  _ = 50;
function AdminMensajes({
  onLivePreviewChange: e = () => {},
  onDirtyChange: t = () => {},
}) {
  let [n, v] = (0, h.useState)([]),
    [y, b] = (0, h.useState)(!0),
    [x, S] = (0, h.useState)(null),
    [loadError, setLoadError] = (0, h.useState)(``),
    C = (0, h.useCallback)(
      async () =>
        (
          await c(d(s(p, `mensajes_contacto`), u(`fecha`, `desc`), l(_)))
        ).docs.map((e) => {
          let t = e.data();
          return {
            id: e.id,
            remitente: t.remitente || `Anonimo`,
            correo: t.correo || `-`,
            consulta_sugerencia: t.consulta_sugerencia || ``,
            fecha: t.fecha?.toDate?.() || null,
          };
        }),
      [],
    );
  (0, h.useEffect)(() => {
    let e = !0;
    return (
      C()
        .then((t) => {
          e && v(t);
        })
        .catch(() => {
          e && setLoadError(`No se pudieron cargar los mensajes. Verifica tus permisos y pulsa Actualizar para volver a intentar.`);
        })
        .finally(() => {
          e && b(!1);
        }),
      () => {
        e = !1;
      }
    );
  }, [C]);
  let w = (0, h.useCallback)(async () => {
    b(!0);
    setLoadError(``);
    try {
      v(await C());
    } catch {
      setLoadError(`No se pudieron cargar los mensajes. Verifica tus permisos y pulsa Actualizar para volver a intentar.`);
    } finally {
      b(!1);
    }
  }, [C]);
  (0, h.useEffect)(
    () => () => {
      (t(!1), e(null));
    },
    [t, e],
  );
  let T = async (e) => {
      if (confirm(`Eliminar este mensaje?`))
        try {
          (await f(
            m,
            `adminDeleteContactMessage`,
          )({
            id: e,
          }),
            v((t) => t.filter((t) => t.id !== e)),
            x === e && S(null));
        } catch (e) {
          (console.error(`No se pudo eliminar el mensaje:`, e),
            alert(
              e?.message ||
                `No se pudo eliminar el mensaje. Verifica tus permisos.`,
            ));
        }
    },
    E = (e) =>
      e
        ? e.toLocaleDateString(`es-EC`, {
            day: `numeric`,
            month: `short`,
            year: `numeric`,
            hour: `2-digit`,
            minute: `2-digit`,
          })
        : `-`;
  return (
    <div className="admin-messages">
      <div className="messages-intro">
        <p>Atención a visitantes</p>
        <span>Consultas y sugerencias recibidas desde la web.</span>
      </div>
      <div className="admin-table-card messages-inbox">
        <div className="admin-table-header messages-inbox-header">
          <div className="messages-inbox-title">
            <span className="messages-header-icon"><Icon_b aria-hidden="true" /></span>
            <div><h2>Bandeja de entrada <span className="messages-count">{n.length}</span></h2><p>Los mensajes más recientes, en un solo lugar.</p></div>
          </div>
          <button type="button" className="btn btn-outline messages-refresh" onClick={w} disabled={y}>
            <Icon_ot className={`inline-icon ${y ? "messages-spin" : ""}`} aria-hidden="true" />Actualizar
          </button>
        </div>
        {loadError && <div className="admin-alert admin-alert-error messages-load-error" role="alert">{loadError}</div>}
        {y ? (
          <div className="messages-empty messages-loading" role="status"><span className="messages-empty-icon"><Icon_ot className="messages-spin" aria-hidden="true" /></span><h3>Cargando tu bandeja</h3><p>Estamos consultando los mensajes recibidos.</p></div>
        ) : loadError && n.length === 0 ? (
          <div className="messages-empty messages-empty--error"><span className="messages-empty-icon"><Icon_b aria-hidden="true" /></span><h3>No se pudo abrir la bandeja</h3><p>Pulsa Actualizar para volver a consultar los mensajes.</p></div>
        ) : n.length === 0 ? (
          <div className="messages-empty">
            <span className="messages-empty-icon"><Icon_b aria-hidden="true" /></span>
            <span className="messages-empty-label">Sin mensajes recibidos</span>
            <h3>Tu próxima conversación empieza aquí</h3>
            <p>Cuando un visitante envíe una consulta o sugerencia desde el formulario de contacto, aparecerá en esta bandeja.</p>
            <div className="messages-empty-hint"><Icon_Q aria-hidden="true" /><span>Podrás leer su mensaje y responder desde tu correo.</span></div>
          </div>
        ) : (
          <div className="messages-table-wrap"><table className="messages-table">
            <thead><tr><th>Remitente</th><th>Mensaje</th><th>Recibido</th><th>Acciones</th></tr></thead>
            <tbody>{n.map((e) => (
              <tr key={e.id} onClick={() => S(x === e.id ? null : e.id)} className={`admin-row-clickable messages-row ${x === e.id ? "is-expanded" : ""}`}>
                <td data-label="Remitente"><div className="messages-sender"><span className="messages-sender-avatar" aria-hidden="true">{String(e.remitente).trim().charAt(0).toUpperCase() || "?"}</span><div><strong>{e.remitente}</strong><span>{e.correo}</span></div></div></td>
                <td data-label="Mensaje" className="messages-content-cell"><p className={`messages-preview ${x === e.id ? "is-expanded" : ""}`}>{e.consulta_sugerencia || "Sin texto en el mensaje."}</p><button type="button" className="messages-expand" aria-expanded={x === e.id} onClick={(event) => { event.stopPropagation(); S(x === e.id ? null : e.id); }}>{x === e.id ? "Ocultar mensaje" : "Ver mensaje"}</button></td>
                <td data-label="Recibido" className="messages-date">{E(e.fecha)}</td>
                <td data-label="Acciones"><div className="admin-actions-inline messages-actions">
                  {e.correo && e.correo !== "-" && <a className="action-btn edit-btn" href={`mailto:${e.correo}?subject=Respuesta%20a%20tu%20mensaje%20-%20Promowebapp`} onClick={(event) => event.stopPropagation()} title={`Responder a ${e.correo}`} aria-label={`Responder a ${e.remitente}`}><Icon_Q className="inline-icon" aria-hidden="true" /></a>}
                  <button type="button" className="action-btn del-btn" onClick={(event) => { event.stopPropagation(); T(e.id); }} title="Eliminar mensaje" aria-label={`Eliminar mensaje de ${e.remitente}`}><Icon_lt className="inline-icon" aria-hidden="true" /></button>
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <footer className="messages-inbox-footer"><span><span className="messages-status-dot" aria-hidden="true" />Formulario de contacto del portal</span><span>{!y && n.length >= _ ? `Mostrando los ${_} mensajes más recientes` : "Ordenados del más reciente al más antiguo"}</span></footer>
      </div>
    </div>
  );
}
export { AdminMensajes as default };
