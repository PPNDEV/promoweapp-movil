// Recuperado de AdminSolicitudes-BKDIHLOi.js; ver RECOVERY.md.
import AdminTable from "../components/AdminTable.jsx";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  N as Icon_N,
  ct as Icon_ct,
  d as Icon_d,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import {
  Ht as o,
  K as s,
  T as c,
  et as l,
  qt as u,
} from "../vendor/firebase-firestore-OkXnRsx0.js";
import "../vendor/index.esm-CNPPGjUx.js";
import { i as d } from "../vendor/firebase-functions-CkBZpTK1.js";
import "../vendor/index.esm-CJC8GbWi.js";
import { db as f } from "./firestore.jsx";
import { n as p } from "./firebaseFunctions.jsx";
var m = e(loadReact(), 1),
  h = loadJsxRuntime();
function AdminSolicitudes({ onLivePreviewChange: e = () => {} }) {
  let [t, n] = (0, m.useState)([]),
    [g, _] = (0, m.useState)(!0),
    [v, y] = (0, m.useState)(``),
    [b, x] = (0, m.useState)(``),
    [S, C] = (0, m.useState)(null);
  ((0, m.useEffect)(() => {
    let e = s(
      l(o(f, `solicitudes_negocios`)),
      (e) => {
        let t = e.docs.map((e) => ({
          ...e.data(),
          id: e.id,
        }));
        (n(t), _(!1));
      },
      (e) => {
        (console.error(e),
          y(`Error al cargar las solicitudes. Verifica tus permisos.`),
          _(!1));
      },
    );
    return () => e();
  }, []),
    (0, m.useEffect)(() => {
      e({
        section: `solicitudes`,
        path: `/admin`,
        image: ``,
        badge: `Bandeja de Entrada`,
        title: `Solicitudes Pendientes: ${t.length}`,
        subtitle: `Revisa y aprueba negocios`,
        body: `Administra las solicitudes enviadas desde la App o formularios web.`,
        status: `Moderación`,
      });
    }, [t.length, e]),
    (0, m.useEffect)(() => {
      if (!b && !v) return;
      let e = setTimeout(() => {
        (x(``), y(``));
      }, 4500);
      return () => clearTimeout(e);
    }, [b, v]));
  let w = async (e) => {
      if (S) return;
      (y(``), x(``), C(e.id));
      try {
        let { categoria: t, id: n, ...r } = e;
        if (!t) throw Error(`La solicitud no tiene una categoría definida.`);
        (await d(
          p,
          `adminUpsertContent`,
        )({
          kind: `listing`,
          nodeKey: t,
          itemData: r,
          id: n || e.id,
        }),
          await c(u(f, `solicitudes_negocios`, n || e.id)),
          x(`Solicitud aprobada y publicada correctamente.`));
      } catch (e) {
        y(e.message || `Error al aprobar la solicitud.`);
      } finally {
        C(null);
      }
    },
    T = async (e) => {
      if (S) return;
      if (
        (y(``),
        x(``),
        confirm(`¿Estás seguro de rechazar y eliminar esta solicitud?`))
      ) {
        C(e);
        try {
          (await c(u(f, `solicitudes_negocios`, e)),
            x(`Solicitud rechazada y eliminada.`));
        } catch (e) {
          y(e.message || `Error al rechazar la solicitud.`);
        } finally {
          C(null);
        }
      }
    };
  return (
    <div>
      <div className={`admin-table-card admin-table-card-spaced`}>
        <div className={`admin-table-header`}>
          <h2>
            <Icon_N className={`inline-icon`} aria-hidden={`true`} />
            {`Solicitudes Pendientes (`}
            {t.length}
            {`)`}
          </h2>
        </div>
        {v && <div className={`admin-alert admin-alert-error`}>{v}</div>}
        {b && <div className={`admin-alert admin-alert-success`}>{b}</div>}
        {g ? (
          <div
            className={`admin-loading-state`}
          >{`Cargando solicitudes...`}</div>
        ) : t.length === 0 ? (
          <div className={`admin-empty-state`}>
            <span className={`admin-empty-icon`}>
              <Icon_N aria-hidden={`true`} />
            </span>
            <h3>{`Bandeja al día`}</h3>
            <p>{`No hay solicitudes de negocios pendientes por revisar. Cuando llegue una nueva, aparecerá aquí para que la apruebes o rechaces.`}</p>
          </div>
        ) : (
          <AdminTable label="Solicitudes de negocios" labels={["Negocio", "Categoría", "Contacto", "Acciones"]}>
            <thead>
              <tr>
                <th>{`Negocio`}</th>
                <th>{`Categoría`}</th>
                <th>{`Contacto`}</th>
                <th>{`Acciones`}</th>
              </tr>
            </thead>
            <tbody>
              {t.map((e) => (
                <tr key={e.id}>
                  <td>
                    <strong>{e.nombre || e.title || `Sin nombre`}</strong>
                  </td>
                  <td>
                    <span className={`badge badge-ocean`}>{e.categoria}</span>
                  </td>
                  <td>{e.contacto || e.email || `No provisto`}</td>
                  <td>
                    <button
                      className={`action-btn edit-btn`}
                      onClick={() => w(e)}
                      disabled={!!S}
                      title={`Aprobar y publicar`}
                    >
                      <Icon_d className={`inline-icon`} aria-hidden={`true`} />
                      {`Aprobar`}
                    </button>
                    <button
                      className={`action-btn del-btn`}
                      onClick={() => T(e.id)}
                      disabled={!!S}
                      title={`Rechazar y eliminar`}
                    >
                      <Icon_ct className={`inline-icon`} aria-hidden={`true`} />
                      {`Rechazar`}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </div>
    </div>
  );
}
export { AdminSolicitudes as default };
