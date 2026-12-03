import { useEffect, useMemo, useState } from "react";
import {
  FaSave,
  FaSyncAlt,
  FaTimes,
  FaTrash,
  FaUserPlus,
  FaUserShield,
} from "react-icons/fa";
import { useAuth } from "../context/useAuth";

const initialForm = {
  displayName: "",
  email: "",
  password: "",
  role: "visualizador",
};

const roleOptions = [
  { value: "administrador", label: "Administrador" },
  { value: "editor", label: "Editor" },
  { value: "visualizador", label: "Visualizador" },
];

function getRoleLabel(role) {
  return roleOptions.find((option) => option.value === role)?.label || role;
}

function hasChanges(form) {
  return Boolean(form.displayName || form.email || form.password);
}

export default function AdminUsuarios({
  onLivePreviewChange = () => {},
  onDirtyChange = () => {},
}) {
  const {
    user,
    users,
    createUser,
    updateUserRole,
    deleteUser,
    refreshUsers,
    canManageUsers,
  } = useAuth();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [savingRole, setSavingRole] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshUsers();
    } finally {
      setRefreshing(false);
    }
  };

  // Al abrir la sección, recarga la lista autoritativa para incluir cuentas
  // recién creadas o editores aprobados que aún no estén en la vista en vivo.
  useEffect(() => {
    void refreshUsers();
  }, [refreshUsers]);
  const renderInlineCreateForm = false;

  const adminCount = useMemo(
    () =>
      users.filter(
        (entry) =>
          entry.role === "administrador" &&
          entry.active !== false &&
          !entry.disabled &&
          !entry.deletedAt,
      ).length,
    [users],
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!canManageUsers) {
      setError("Solo un administrador puede crear usuarios.");
      return;
    }
    if (!form.displayName || !form.email || !form.password) {
      setError("Completa nombre, correo y contraseña antes de crear el usuario.");
      return;
    }

    setCreating(true);
    try {
      await createUser(form);
      setSuccess("Usuario creado correctamente.");
      setForm(initialForm);
      setShowCreateForm(false);
    } catch (creationError) {
      setError(creationError.message || "No se pudo crear el usuario.");
    } finally {
      setCreating(false);
    }
  };

  const openCreateForm = () => {
    if (!canManageUsers) {
      setError("Solo un administrador puede crear usuarios.");
      return;
    }

    setError("");
    setSuccess("");
    setShowCreateForm(true);
  };

  const closeCreateForm = () => {
    setForm(initialForm);
    setShowCreateForm(false);
    setError("");
  };

  const handleRoleChange = async (uid, role) => {
    setError("");
    setSuccess("");
    setSavingRole(uid);

    try {
      await updateUserRole(uid, role);
      setSuccess("Rol actualizado correctamente.");
    } catch (updateError) {
      setError(updateError.message || "No se pudo actualizar el rol.");
    } finally {
      setSavingRole(null);
    }
  };

  const handleDelete = async (uid) => {
    setError("");
    setSuccess("");

    if (!confirm("¿Eliminar este usuario?")) {
      return;
    }

    setSavingRole(uid);
    try {
      await deleteUser(uid);
      setSuccess("Usuario eliminado correctamente.");
    } catch (deleteError) {
      setError(deleteError.message || "No se pudo eliminar el usuario.");
    } finally {
      setSavingRole(null);
    }
  };

  useEffect(() => {
    onDirtyChange(hasChanges(form));
  }, [form, onDirtyChange]);

  useEffect(() => {
    onLivePreviewChange({
      section: "usuarios",
      path: "/admin",
      image: "",
      badge: "Roles y permisos",
      title: `Usuarios registrados: ${users.length}`,
      subtitle: `Administradores activos: ${adminCount}`,
      body: canManageUsers
        ? "Puedes crear usuarios y asignar roles del sistema."
        : "Tienes acceso de consulta a usuarios y roles.",
      status: canManageUsers ? "Administración habilitada" : "Solo lectura",
    });
  }, [users.length, adminCount, canManageUsers, onLivePreviewChange]);

  useEffect(
    () => () => {
      onDirtyChange(false);
      onLivePreviewChange(null);
    },
    [onDirtyChange, onLivePreviewChange],
  );

  return (
    <div>
      <div className="admin-table-card admin-table-card-spaced">
        <div className="admin-table-header">
          <h2>
            <FaUserShield className="inline-icon" aria-hidden="true" />
            Gestión de Roles ({users.length})
          </h2>
          <div className="admin-header-actions">
            <button
              className="btn btn-outline"
              onClick={handleRefresh}
              disabled={refreshing}
              type="button"
            >
              <FaSyncAlt className="inline-icon" aria-hidden="true" />
              {refreshing ? "Actualizando..." : "Actualizar"}
            </button>
            <button
              className="btn btn-primary"
              onClick={openCreateForm}
              disabled={!canManageUsers}
              type="button"
            >
              <FaUserPlus className="inline-icon" aria-hidden="true" />
              Crear Usuario
            </button>
          </div>
        </div>

        <div className="admin-users-meta">
          <span>Usuario activo: {user?.displayName || user?.email}</span>
          <span>Rol actual: {getRoleLabel(user?.role)}</span>
          <span>Administradores: {adminCount}</span>
        </div>

        {!canManageUsers && (
          <div className="admin-readonly-note">
            Solo los administradores pueden crear usuarios o cambiar permisos.
          </div>
        )}

        {error && <div className="admin-alert admin-alert-error">{error}</div>}
        {success && (
          <div className="admin-alert admin-alert-success">{success}</div>
        )}

        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((entry) => (
              <tr key={entry.uid}>
                <td>
                  <strong>{entry.displayName}</strong>
                </td>
                <td>{entry.email || "No disponible"}</td>
                <td>
                  <select
                    value={entry.role}
                    onChange={(e) =>
                      handleRoleChange(entry.uid, e.target.value)
                    }
                    disabled={!canManageUsers || savingRole === entry.uid}
                  >
                    {roleOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <span
                    className={`badge ${
                      entry.active === false || entry.disabled || entry.deletedAt
                        ? "badge-muted"
                        : "badge-ocean"
                    }`}
                  >
                    {entry.active === false || entry.disabled || entry.deletedAt
                      ? "Inactivo"
                      : "Activo"}
                  </span>
                </td>
                <td>
                  <button
                    className="action-btn del-btn"
                    onClick={() => handleDelete(entry.uid)}
                    disabled={!canManageUsers || entry.uid === user?.uid || savingRole === entry.uid}
                  >
                    <FaTrash className="inline-icon" aria-hidden="true" />
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {renderInlineCreateForm && (
          <form className="admin-user-form" onSubmit={handleCreate}>
            <div className="admin-table-header">
              <h2>Crear Usuario</h2>
            </div>

            <div className="modal-field">
              <label>Nombre</label>
              <input
                type="text"
                value={form.displayName}
                onChange={(e) =>
                  setForm({ ...form, displayName: e.target.value })
                }
                placeholder="Ej: Editor Turismo"
                disabled={!canManageUsers}
                required
              />
            </div>

            <div className="modal-field">
              <label>Correo</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="usuario@santarosa.ec"
                disabled={!canManageUsers}
                required
              />
            </div>

            <div className="modal-field">
              <label>Contraseña</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
                placeholder="Mínimo recomendado: 8 caracteres"
                disabled={!canManageUsers}
                required
              />
            </div>

            <div className="modal-field">
              <label>Rol</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                disabled={!canManageUsers}
              >
                {roleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="modal-actions">
              <button
                className="btn btn-outline"
                type="button"
                onClick={closeCreateForm}
              >
                Cancelar
              </button>
              <button
                className="btn btn-primary"
                type="submit"
                disabled={!canManageUsers || creating}
              >
                {creating ? (
                  <span className="btn-spinner" aria-hidden="true" />
                ) : (
                  <FaSave className="inline-icon" aria-hidden="true" />
                )}
                {creating ? "Creando..." : "Crear Usuario"}
              </button>
            </div>
          </form>
        )}
      </div>

      {showCreateForm && (
        <div className="modal-overlay" onClick={closeCreateForm}>
          <div
            className="modal-box admin-user-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h2>Crear Usuario</h2>
              <button
                className="action-btn"
                type="button"
                onClick={closeCreateForm}
                aria-label="Cerrar formulario"
              >
                <FaTimes className="inline-icon" aria-hidden="true" />
              </button>
            </div>

            {error && (
              <div className="admin-alert admin-alert-error">{error}</div>
            )}

            <form
              className="admin-user-form admin-user-modal-form"
              onSubmit={handleCreate}
            >
              <div className="modal-field">
                <label>Nombre</label>
                <input
                  type="text"
                  value={form.displayName}
                  onChange={(e) =>
                    setForm({ ...form, displayName: e.target.value })
                  }
                  placeholder="Ej: Editor Turismo"
                  disabled={!canManageUsers}
                  required
                />
              </div>

              <div className="modal-field">
                <label>Correo</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="usuario@santarosa.ec"
                  disabled={!canManageUsers}
                  required
                />
              </div>

              <div className="modal-field">
                <label>Contraseña</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  placeholder="Mínimo recomendado: 8 caracteres"
                  disabled={!canManageUsers}
                  required
                />
              </div>

              <div className="modal-field">
                <label>Rol</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  disabled={!canManageUsers}
                >
                  {roleOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-actions">
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={closeCreateForm}
                >
                  Cancelar
                </button>
                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={!canManageUsers}
                >
                  <FaSave className="inline-icon" aria-hidden="true" />
                  Crear Usuario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
