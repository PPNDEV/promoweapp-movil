import { useEffect, useMemo, useState } from "react";
import { FaCamera, FaEdit, FaSave, FaTimes, FaVideo } from "react-icons/fa";
import { useContent } from "../context/useContent";
import AdminImageField from "./AdminImageField";
import ContentImage from "../components/ContentImage";
import {
  createContentId,
  uploadContentImageVariants,
} from "../services/uploadService";
import {
  canManageContentItem,
  getEditorOwnershipNote,
  getVisibleAdminItems,
} from "./adminOwnership";

function hasDraftChanges(currentForm, initialForm) {
  return JSON.stringify(currentForm) !== JSON.stringify(initialForm);
}

export default function AdminGaleria({
  canEdit = true,
  currentUser = null,
  onLivePreviewChange = () => {},
  onDirtyChange = () => {},
}) {
  const { galeria, upsertGaleria, deleteGaleria } = useContent();
  const [form, setForm] = useState({ url: "", titulo: "", tipo: "foto" });
  const [initialForm, setInitialForm] = useState({
    url: "",
    titulo: "",
    tipo: "foto",
  });
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const visibleGaleria = useMemo(
    () => getVisibleAdminItems(galeria, currentUser, canEdit),
    [galeria, currentUser, canEdit],
  );
  const ownershipNote = getEditorOwnershipNote(currentUser, canEdit);
  const canCreateGaleria = canManageContentItem(null, currentUser, canEdit);

  const openNew = () => {
    if (!canCreateGaleria) return;

    const nextForm = { url: "", titulo: "", tipo: "foto" };
    setForm(nextForm);
    setInitialForm(nextForm);
    setEditing(null);
    setImageFile(null);
    setImagePreviewUrl("");
    setError("");
    setShowForm(true);
  };

  const openEdit = (item) => {
    if (!canManageContentItem(item, currentUser, canEdit)) return;

    const nextForm = { ...item };
    setForm(nextForm);
    setInitialForm(nextForm);
    setEditing(item.id);
    setImageFile(null);
    setImagePreviewUrl("");
    setError("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
    setImageFile(null);
    setImagePreviewUrl("");
  };

  const handleImageFileChange = (file) => {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
    }
    setImageFile(file);
    setImagePreviewUrl(file ? URL.createObjectURL(file) : "");
  };

  const save = async () => {
    if (
      !canManageContentItem(editing ? initialForm : null, currentUser, canEdit) ||
      saving
    )
      return;
    if (!form.url && !imageFile) {
      setError("Selecciona una imagen o escribe una URL antes de guardar.");
      return;
    }

    const itemId = editing || createContentId("galeria", form.titulo);
    setSaving(true);
    setError("");
    try {
      const variants = imageFile
        ? await uploadContentImageVariants(imageFile, "galeria", itemId)
        : { image: form.url, card: form.card || "", small: form.small || "", thumbnail: form.thumbnail || form.url };

      await upsertGaleria({
        ...form,
        url: variants.image,
        imagen: variants.image,
        card: variants.card || "",
        small: variants.small || "",
        thumbnail: variants.thumbnail,
        active: form.active !== false,
        id: itemId,
      });

      const resetForm = { url: "", titulo: "", tipo: "foto" };
      setForm(resetForm);
      setInitialForm(resetForm);
      setEditing(null);
      setImageFile(null);
      setImagePreviewUrl("");
      setShowForm(false);
    } catch (saveError) {
      setError(saveError?.message || "No se pudo guardar la imagen.");
    } finally {
      setSaving(false);
    }
  };

  const del = (item) => {
    if (!canManageContentItem(item, currentUser, canEdit)) return;

    setDeleteError("");
    setPendingDelete(item);
  };

  const confirmDelete = async () => {
    if (
      !pendingDelete ||
      !canManageContentItem(pendingDelete, currentUser, canEdit) ||
      deletingId
    )
      return;

    setDeleteError("");
    setDeletingId(pendingDelete.id);
    try {
      await deleteGaleria(pendingDelete.id);
      setPendingDelete(null);
    } catch (error) {
      setDeleteError(
        error?.message || "No se pudo eliminar la imagen. Intenta nuevamente.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const previewItem = {
    url: imagePreviewUrl || form.url || "",
    titulo: form.titulo || "Titulo de la imagen",
    tipo: form.tipo || "foto",
  };

  useEffect(() => {
    if (!showForm) {
      onLivePreviewChange(null);
      return;
    }

    onLivePreviewChange({
      section: "galeria",
      path: "/galeria",
      image: previewItem.url,
      badge: previewItem.tipo === "video" ? "Video" : "Foto",
      title: previewItem.titulo,
      subtitle: "Elemento de galeria",
      body: "Vista previa de como aparecera en la galeria publica.",
      status: "Edicion en curso",
    });
  }, [
    showForm,
    previewItem.url,
    previewItem.titulo,
    previewItem.tipo,
    onLivePreviewChange,
  ]);

  useEffect(() => {
    if (!showForm) {
      onDirtyChange(false);
      return;
    }

    onDirtyChange(hasDraftChanges(form, initialForm) || Boolean(imageFile));
  }, [showForm, form, initialForm, imageFile, onDirtyChange]);

  useEffect(
    () => () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
      onDirtyChange(false);
      onLivePreviewChange(null);
    },
    [imagePreviewUrl, onDirtyChange, onLivePreviewChange],
  );

  return (
    <div>
      <div className="admin-table-card">
        <div className="admin-table-header">
          <h2>
            <FaCamera className="inline-icon" aria-hidden="true" />
            Galeria ({visibleGaleria.length})
          </h2>
          <button
            className="btn btn-primary"
            onClick={openNew}
            disabled={!canCreateGaleria}
          >
            + Agregar
          </button>
        </div>

        {!canEdit && (
          <div className="admin-readonly-note">
            Modo visualizador: el contenido de galeria es solo de lectura.
          </div>
        )}
        {ownershipNote && (
          <div className="admin-readonly-note">{ownershipNote}</div>
        )}

        {showForm && (
          <div className="admin-inline-editor">
            <div className="admin-inline-editor-fields">
              {error && (
                <div className="admin-alert admin-alert-error">{error}</div>
              )}
              <AdminImageField
                label="Imagen de galeria"
                value={form.url}
                selectedFile={imageFile}
                onFileChange={handleImageFileChange}
                onUrlChange={(nextUrl) => setForm({ ...form, url: nextUrl })}
              />

              <div className="admin-inline-field">
                <label>Titulo</label>
                <input
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  placeholder="Descripcion..."
                />
              </div>

              <div className="admin-inline-field">
                <label>Tipo</label>
                <select
                  value={form.tipo}
                  onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                >
                  <option value="foto">Foto</option>
                  <option value="video">Video</option>
                </select>
              </div>

              <div className="admin-inline-actions">
                <button
                  className="btn btn-primary"
                  onClick={save}
                  disabled={saving}
                >
                  {saving ? (
                    <span className="btn-spinner" aria-hidden="true" />
                  ) : (
                    <FaSave className="inline-icon" aria-hidden="true" />
                  )}
                  {saving ? "Optimizando y guardando..." : "Guardar"}
                </button>
                <button
                  className="btn btn-outline"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancelar
                </button>
              </div>
            </div>

            <div className="admin-inline-preview">
              <h3 className="admin-preview-title">Vista previa de galeria</h3>
              <article className="admin-gallery-preview-card">
                <ContentImage
                  src={previewItem.url}
                  alt={previewItem.titulo}
                />
                <div className="admin-gallery-preview-body">
                  <span className="badge badge-ocean">
                    {previewItem.tipo === "video" ? (
                      <>
                        <FaVideo className="inline-icon" aria-hidden="true" />
                        Video
                      </>
                    ) : (
                      <>
                        <FaCamera className="inline-icon" aria-hidden="true" />
                        Foto
                      </>
                    )}
                  </span>
                  <p>{previewItem.titulo}</p>
                </div>
              </article>
            </div>
          </div>
        )}

        <div className="admin-gallery-grid">
          {visibleGaleria.map((item) => (
            <div key={item.id} className="admin-gallery-item">
              <img
                src={item.url}
                alt={item.titulo}
                className="admin-gallery-image"
                loading="lazy"
                decoding="async"
              />
              <div className="admin-gallery-title">{item.titulo}</div>
              <div className="admin-gallery-actions">
                <button
                  className="action-btn edit-btn"
                  onClick={() => openEdit(item)}
                  disabled={!canManageContentItem(item, currentUser, canEdit)}
                >
                  <FaEdit className="inline-icon" aria-hidden="true" />
                </button>
              </div>
              <button
                onClick={() => del(item)}
                disabled={!canManageContentItem(item, currentUser, canEdit)}
                className="admin-gallery-delete"
                title="Eliminar imagen"
              >
                <FaTimes aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {pendingDelete && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-delete-title"
        >
          <div
            className="modal-box admin-confirm-dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setPendingDelete(null)}
              disabled={Boolean(deletingId)}
              aria-label="Cerrar"
            >
              x
            </button>
            <div className="admin-confirm-icon">
              <FaTimes aria-hidden="true" />
            </div>
            <h2 id="gallery-delete-title">Eliminar foto de la galeria</h2>
            <p>
              Se quitara "{pendingDelete.titulo || "esta imagen"}" de la
              galeria publica. Esta accion no se puede deshacer desde el panel.
            </p>
            {deleteError && (
              <div className="admin-alert admin-alert-error">{deleteError}</div>
            )}
            <div className="modal-actions">
              <button
                className="btn btn-outline"
                onClick={() => setPendingDelete(null)}
                disabled={Boolean(deletingId)}
              >
                Cancelar
              </button>
              <button
                className="btn btn-danger"
                onClick={confirmDelete}
                disabled={Boolean(deletingId)}
              >
                {deletingId ? "Eliminando..." : "Eliminar foto"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
