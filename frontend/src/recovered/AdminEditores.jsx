// Recuperado de AdminEditores-CxJgmMmJ.js; ver RECOVERY.md.
import AdminTable from "../components/AdminTable.jsx";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  at as Icon_at,
  ct as Icon_ct,
  d as Icon_d,
  j as Icon_j,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useAuth } from "./App.jsx";
import {
  Ht as c,
  K as l,
  et as u,
} from "../vendor/firebase-firestore-OkXnRsx0.js";
import "../vendor/index.esm-CNPPGjUx.js";
import { i as d } from "../vendor/firebase-functions-CkBZpTK1.js";
import "../vendor/index.esm-CJC8GbWi.js";
import { db as f } from "./firestore.jsx";
import { n as p } from "./firebaseFunctions.jsx";
var m = e(loadReact(), 1),
  h = loadJsxRuntime(),
  g = {
    pendiente_ruc: `Pendiente de RUC`,
    aprobada: `Aprobada`,
    rechazada: `Rechazada`,
  },
  _ = {
    gastronomia: `Gastronomía`,
    hospedajes: `Hospedaje`,
    actividades: `Actividades`,
    eventos: `Eventos`,
    transporte: `Transporte`,
    floraFauna: `Naturaleza`,
    otro: `Otro`,
  };
function AdminEditores({ onLivePreviewChange: e = () => {} }) {
  let { refreshUsers: t } = useAuth(),
    [n, v] = (0, m.useState)([]),
    [y, b] = (0, m.useState)(!0),
    [x, S] = (0, m.useState)(``),
    [C, w] = (0, m.useState)(``),
    [T, E] = (0, m.useState)(null);
  (0, m.useEffect)(() => {
    let e = l(
      u(c(f, `solicitudes_editores`)),
      (e) => {
        let t = e.docs.map((e) => ({
          ...e.data(),
          id: e.id,
        }));
        (v(t), b(!1));
      },
      (e) => {
        (console.error(e),
          S(`Error al cargar las solicitudes. Verifica tus permisos.`),
          b(!1));
      },
    );
    return () => e();
  }, []);
  let D = (0, m.useMemo)(
      () => n.filter((e) => e.estado === `pendiente_ruc`),
      [n],
    ),
    O = (0, m.useMemo)(
      () => n.filter((e) => e.estado !== `pendiente_ruc`),
      [n],
    );
  ((0, m.useEffect)(() => {
    e({
      section: `editores`,
      path: `/admin`,
      image: ``,
      badge: `Validación de RUC`,
      title: `Solicitudes de editor: ${D.length}`,
      subtitle: `Valida el RUC y activa cuentas`,
      body: `Aprueba comerciantes locales para que gestionen su propio catálogo.`,
      status: `Moderación`,
    });
  }, [D.length, e]),
    (0, m.useEffect)(() => {
      if (!C && !x) return;
      let e = setTimeout(() => {
        (w(``), S(``));
      }, 4500);
      return () => clearTimeout(e);
    }, [C, x]));
  let k = async (e) => {
      if (T) return;
      (S(``), w(``), E(e.id));
      try {
        (await d(
          p,
          `aprobarSolicitudEditor`,
        )({
          uid: e.uid || e.id,
        }),
          await t(),
          w(`${e.negocio || `Editor`} aprobado correctamente.`));
      } catch (e) {
        S(e.message || `Error al aprobar la solicitud.`);
      } finally {
        E(null);
      }
    },
    A = async (e) => {
      if (T) return;
      if (
        (S(``),
        w(``),
        confirm(`¿Rechazar esta solicitud? La cuenta quedará deshabilitada.`))
      ) {
        E(e.id);
        try {
          (await d(
            p,
            `rechazarSolicitudEditor`,
          )({
            uid: e.uid || e.id,
          }),
            w(`Solicitud rechazada.`));
        } catch (e) {
          S(e.message || `Error al rechazar la solicitud.`);
        } finally {
          E(null);
        }
      }
    };
  return (
    <div>
      <div className={`admin-table-card admin-table-card-spaced`}>
        <div className={`admin-table-header`}>
          <h2>
            <Icon_at className={`inline-icon`} aria-hidden={`true`} />
            {`Solicitudes de editor (`}
            {D.length}
            {`)`}
          </h2>
        </div>
        {x && <div className={`admin-alert admin-alert-error`}>{x}</div>}
        {C && <div className={`admin-alert admin-alert-success`}>{C}</div>}
        {y ? (
          <div
            className={`admin-loading-state`}
          >{`Cargando solicitudes...`}</div>
        ) : D.length === 0 ? (
          <div className={`admin-empty-state`}>
            <span className={`admin-empty-icon`}>
              <Icon_j aria-hidden={`true`} />
            </span>
            <h3>{`Sin solicitudes pendientes`}</h3>
            <p>{`Cuando un comerciante local se registre como editor desde el sitio web, su solicitud con RUC aparecerá aquí para que valides y actives su cuenta.`}</p>
          </div>
        ) : (
          <AdminTable label="Solicitudes de editores" labels={["Negocio", "Responsable", "RUC", "Categoría", "Isla", "Acciones"]}>
            <thead>
              <tr>
                <th>{`Negocio`}</th>
                <th>{`Responsable`}</th>
                <th>{`RUC`}</th>
                <th>{`Categoría`}</th>
                <th>{`Isla`}</th>
                <th>{`Acciones`}</th>
              </tr>
            </thead>
            <tbody>
              {D.map((e) => (
                <tr key={e.id}>
                  <td>
                    <strong>{e.negocio || `Sin nombre`}</strong>
                  </td>
                  <td>
                    {e.nombre || `-`}
                    <br />
                    <small>{e.email}</small>
                  </td>
                  <td>{e.ruc}</td>
                  <td>
                    <span className={`badge badge-ocean`}>
                      {_[e.categoria] || e.categoria || `Otro`}
                    </span>
                  </td>
                  <td>{e.isla || `-`}</td>
                  <td>
                    <button
                      className={`action-btn edit-btn`}
                      onClick={() => k(e)}
                      disabled={!!T}
                      title={`Validar RUC y activar editor`}
                    >
                      <Icon_d className={`inline-icon`} aria-hidden={`true`} />
                      {`Aprobar`}
                    </button>
                    <button
                      className={`action-btn del-btn`}
                      onClick={() => A(e)}
                      disabled={!!T}
                      title={`Rechazar y deshabilitar cuenta`}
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
      {O.length > 0 && (
        <div className={`admin-table-card admin-table-card-spaced`}>
          <div className={`admin-table-header`}>
            <h2>{`Historial`}</h2>
          </div>
          <AdminTable label="Historial de solicitudes de editores" labels={["Negocio", "Responsable", "RUC", "Estado"]}>
            <thead>
              <tr>
                <th>{`Negocio`}</th>
                <th>{`Responsable`}</th>
                <th>{`RUC`}</th>
                <th>{`Estado`}</th>
              </tr>
            </thead>
            <tbody>
              {O.map((e) => (
                <tr key={e.id}>
                  <td>
                    <strong>{e.negocio || `Sin nombre`}</strong>
                  </td>
                  <td>{e.nombre || e.email || `-`}</td>
                  <td>{e.ruc}</td>
                  <td>
                    <span
                      className={`badge ${e.estado === `aprobada` ? `badge-ocean` : `badge-gold`}`}
                    >
                      {g[e.estado] || e.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </div>
      )}
    </div>
  );
}
export { AdminEditores as default };
