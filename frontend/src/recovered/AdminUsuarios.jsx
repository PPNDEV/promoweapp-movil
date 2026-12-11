import PromoSelect from "../components/PromoSelect.jsx";
// Recuperado de AdminUsuarios-B1ZQwmfG.js; ver RECOVERY.md.
import AdminTable from "../components/AdminTable.jsx";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  ct as Icon_ct,
  dt as Icon_dt,
  et as Icon_et,
  lt as Icon_lt,
  ot as Icon_ot,
  ut as Icon_ut,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useAuth } from "./App.jsx";
import { isEnabledAdministrator, emailVerificationLabel } from "../lib/adminUserState.js";
var u = e(loadReact(), 1),
  d = loadJsxRuntime(),
  f = {
    displayName: ``,
    email: ``,
    password: ``,
    role: `visualizador`,
  },
  p = [
    {
      value: `administrador`,
      label: `Administrador`,
    },
    {
      value: `editor`,
      label: `Editor`,
    },
    {
      value: `visualizador`,
      label: `Visualizador`,
    },
  ];
function m(e) {
  return p.find((t) => t.value === e)?.label || e;
}
function h(e) {
  return !!(e.displayName || e.email || e.password);
}
function AdminUsuarios({
  onLivePreviewChange: e = () => {},
  onDirtyChange: t = () => {},
}) {
  let {
      user: n,
      users: g,
      createUser: _,
      updateUserRole: v,
      deleteUser: y,
      refreshUsers: b,
      canManageUsers: x,
    } = useAuth(),
    [S, C] = (0, u.useState)(f),
    [w, T] = (0, u.useState)(``),
    [E, D] = (0, u.useState)(``),
    [O, k] = (0, u.useState)(null),
    [A, j] = (0, u.useState)(!1),
    [M, N] = (0, u.useState)(!1),
    [P, F] = (0, u.useState)(!1),
    I = async () => {
      j(!0);
      try {
        await b();
        T(``);
      } catch (error) {
        T(error?.message || `No se pudieron cargar los usuarios. Pulsa Actualizar para volver a intentar.`);
      } finally {
        j(!1);
      }
    };
  (0, u.useEffect)(() => {
    let active = !0;
    b().catch(() => {
      active && T(`No se pudieron cargar los usuarios. Pulsa Actualizar para volver a intentar.`);
    });
    return () => { active = !1; };
  }, [b]);
  let L = (0, u.useMemo)(
      () =>
        g.filter(isEnabledAdministrator).length,
      [g],
    ),
    R = async (e) => {
      if ((e.preventDefault(), T(``), D(``), !x)) {
        T(`Solo un administrador puede crear usuarios.`);
        return;
      }
      if (!S.displayName || !S.email || !S.password) {
        T(`Completa nombre, correo y contraseña antes de crear el usuario.`);
        return;
      }
      if (M) return;
      if (![ `editor`, `visualizador` ].includes(S.role)) {
        T(`Crea la cuenta como editor o visualizador. Después de verificar su correo podrás asignarle Administrador desde la tabla.`);
        return;
      }
      N(!0);
      try {
        (await _(S), D(`Usuario creado correctamente.`), C(f), F(!1));
      } catch (e) {
        T(e.message || `No se pudo crear el usuario.`);
      } finally {
        N(!1);
      }
    },
    z = () => {
      if (!x) {
        T(`Solo un administrador puede crear usuarios.`);
        return;
      }
      (T(``), D(``), F(!0));
    },
    B = () => {
      if (M) return;
      (C(f), F(!1), T(``));
    },
    V = async (e, t) => {
      if (O) return;
      if (t === `administrador` && g.find((user) => user.uid === e)?.emailVerified !== !0) {
        T(`El usuario debe verificar su correo antes de recibir el rol Administrador. Cuando lo haga, pulsa Actualizar y vuelve a intentarlo.`);
        return;
      }
      (T(``), D(``), k(e));
      try {
        (await v(e, t), D(`Rol actualizado correctamente.`));
      } catch (e) {
        T(e.message || `No se pudo actualizar el rol.`);
      } finally {
        k(null);
      }
    },
    H = async (e) => {
      if (O) return;
      if ((T(``), D(``), confirm(`¿Eliminar este usuario?`))) {
        k(e);
        try {
          (await y(e), D(`Usuario eliminado correctamente.`));
        } catch (e) {
          T(e.message || `No se pudo eliminar el usuario.`);
        } finally {
          k(null);
        }
      }
    };
  return (
    (0, u.useEffect)(() => {
      t(h(S));
    }, [S, t]),
    (0, u.useEffect)(() => {
      e({
        section: `usuarios`,
        path: `/admin`,
        image: ``,
        badge: `Roles y permisos`,
        title: `Usuarios registrados: ${g.length}`,
        subtitle: `Administradores habilitados: ${L}`,
        body: x
          ? `Puedes crear usuarios y asignar roles del sistema.`
          : `Tienes acceso de consulta a usuarios y roles.`,
        status: x ? `Administración habilitada` : `Solo lectura`,
      });
    }, [g.length, L, x, e]),
    (0, u.useEffect)(
      () => () => {
        (t(!1), e(null));
      },
      [t, e],
    ),
    (
      <div>
        <div className={`admin-table-card admin-table-card-spaced`}>
          <div className={`admin-table-header`}>
            <h2>
              <Icon_dt className={`inline-icon`} aria-hidden={`true`} />
              {`Gestión de Roles (`}
              {g.length}
              {`)`}
            </h2>
            <div className={`admin-header-actions`}>
              <button
                className={`btn btn-outline`}
                onClick={I}
                disabled={A}
                type={`button`}
              >
                <Icon_ot className={`inline-icon`} aria-hidden={`true`} />
                {A ? `Actualizando...` : `Actualizar`}
              </button>
              <button
                className={`btn btn-primary`}
                onClick={z}
                disabled={!x}
                type={`button`}
              >
                <Icon_ut className={`inline-icon`} aria-hidden={`true`} />
                {`Crear Usuario`}
              </button>
            </div>
          </div>
          <div className={`admin-users-meta`}>
            <span>
              {`Usuario activo: `}
              {n?.displayName || n?.email}
            </span>
            <span>
              {`Rol actual: `}
              {m(n?.role)}
            </span>
            <span>
              {`Administradores habilitados: `}
              {L}
            </span>
          </div>
          {!x && (
            <div
              className={`admin-readonly-note`}
            >{`Solo los administradores pueden crear usuarios o cambiar permisos.`}</div>
          )}
          {w && <div className={`admin-alert admin-alert-error`}>{w}</div>}
          {E && <div className={`admin-alert admin-alert-success`}>{E}</div>}
          <AdminTable label="Usuarios y permisos" labels={["Nombre", "Correo", "Rol", "Estado", "Acciones"]}>
            <thead>
              <tr>
                <th>{`Nombre`}</th>
                <th>{`Correo`}</th>
                <th>{`Rol`}</th>
                <th>{`Estado`}</th>
                <th>{`Acciones`}</th>
              </tr>
            </thead>
            <tbody>
              {g.map((e) => (
                <tr key={e.uid}>
                  <td>
                    <strong>{e.displayName}</strong>
                  </td>
                  <td>
                    <div>{e.email || `No disponible`}</div>
                    <div className={`admin-comment-empty`}>{emailVerificationLabel(e)}</div>
                  </td>
                  <td>
                    <PromoSelect
                      aria-label={`Rol de ${e.displayName || e.email || e.uid}`}
                      value={e.role}
                      onChange={(t) => V(e.uid, t.target.value)}
                      disabled={!x || !!O}
                    >
                      {p.map((role) => (
                        <option key={role.value} value={role.value} disabled={role.value === `administrador` && e.emailVerified !== !0}>
                          {role.label}
                        </option>
                      ))}
                    </PromoSelect>
                  </td>
                  <td>
                    <span
                      className={`badge ${e.active === !1 || e.disabled || e.deletedAt || (e.role === `administrador` && !isEnabledAdministrator(e)) ? `badge-muted` : `badge-ocean`}`}
                    >
                      {e.active === !1 || e.disabled || e.deletedAt
                        ? `Inactivo`
                        : e.role === `administrador` && !isEnabledAdministrator(e)
                          ? e.emailVerified === !1 ? `Admin pendiente de verificación` : `Habilitación no confirmada`
                          : `Activo`}
                    </span>
                  </td>
                  <td>
                    <button
                      className={`action-btn del-btn`}
                      onClick={() => H(e.uid)}
                      disabled={!x || e.uid === n?.uid || !!O}
                    >
                      <Icon_lt className={`inline-icon`} aria-hidden={`true`} />
                      {`Eliminar`}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
          {!1}
        </div>
        {P && (
          <div className={`modal-overlay`} onClick={B}>
            <div
              className={`modal-box admin-user-modal`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-user-dialog-title"
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`admin-modal-header`}>
                <h2 id="admin-user-dialog-title">{`Crear Usuario`}</h2>
                <button
                  className={`action-btn`}
                  type={`button`}
                  onClick={B}
                  aria-label={`Cerrar formulario`}
                >
                  <Icon_ct className={`inline-icon`} aria-hidden={`true`} />
                </button>
              </div>
              {w && <div className={`admin-alert admin-alert-error`}>{w}</div>}
              <p className={`admin-readonly-note`}>{`Crea la cuenta como editor o visualizador. El titular debe iniciar sesión y verificar su correo; después podrás asignarle Administrador desde la tabla.`}</p>
              <form
                className={`admin-user-form admin-user-modal-form`}
                onSubmit={R}
              >
                <div className={`modal-field`}>
                  <label htmlFor="admin-create-user-name">{`Nombre`}</label>
                  <input
                    id="admin-create-user-name"
                    type={`text`}
                    value={S.displayName}
                    onChange={(e) =>
                      C({
                        ...S,
                        displayName: e.target.value,
                      })
                    }
                    placeholder={`Ej: Editor Turismo`}
                    disabled={!x || M}
                    required={!0}
                  />
                </div>
                <div className={`modal-field`}>
                  <label htmlFor="admin-create-user-email">{`Correo`}</label>
                  <input
                    id="admin-create-user-email"
                    type={`email`}
                    value={S.email}
                    onChange={(e) =>
                      C({
                        ...S,
                        email: e.target.value,
                      })
                    }
                    placeholder={`usuario@santarosa.ec`}
                    disabled={!x || M}
                    required={!0}
                  />
                </div>
                <div className={`modal-field`}>
                  <label htmlFor="admin-create-user-password">{`Contraseña`}</label>
                  <input
                    id="admin-create-user-password"
                    type={`password`}
                    value={S.password}
                    onChange={(e) =>
                      C({
                        ...S,
                        password: e.target.value,
                      })
                    }
                    placeholder={`Al menos 12 caracteres; usa una contraseña única`}
                    minLength={12}
                    maxLength={128}
                    autoComplete={`new-password`}
                    disabled={!x || M}
                    required={!0}
                  />
                </div>
                <div className={`modal-field`}>
                  <label htmlFor="admin-create-user-role">{`Rol`}</label>
                  <PromoSelect
                    id="admin-create-user-role"
                    aria-label="Rol"
                    value={S.role}
                    onChange={(e) =>
                      C({
                        ...S,
                        role: e.target.value,
                      })
                    }
                    disabled={!x || M}
                  >
                    {p.filter((role) => role.value !== `administrador`).map((e) => (
                      <option key={e.value} value={e.value}>
                        {e.label}
                      </option>
                    ))}
                  </PromoSelect>
                </div>
                <div className={`modal-actions`}>
                  <button
                    className={`btn btn-outline`}
                    type={`button`}
                    onClick={B}
                    disabled={M}
                  >{`Cancelar`}</button>
                  <button
                    className={`btn btn-primary`}
                    type={`submit`}
                    disabled={!x || M}
                  >
                    <Icon_et className={`inline-icon`} aria-hidden={`true`} />
                    {`Crear Usuario`}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    )
  );
}
export { AdminUsuarios as default };
