import React from "../vendor/react.js";
import { callBackend, useContent } from "./App.jsx";
import { db } from "./firestore.jsx";
import { collection, query, orderBy, limit, onSnapshot, where } from "../vendor/index.esm-CNPPGjUx.js";
import PromoSelect from "../components/PromoSelect.jsx";
import { t as AdminImageField } from "./AdminImageField.jsx";
import { n as uploadImage } from "./uploadService.jsx";
import { readPublicationDraft } from "../lib/publicationApi.js";
import { publicationAssetKey, publicationErrorMessage } from "../lib/publicationState.js";
import { EDITOR_MODULES, submissionRows, filterSubmissions, submissionTitle, submissionState, submissionReason, submissionReceipt, listingFormData } from "../lib/editorSubmissions.js";
import "../styles/editor-submissions.css";

const blank = () => ({ nombre: "", descripcion: "", isla: "", ubicacion: "", contacto: "", imagen: "", lat: "", lng: "", precio: "", ingredientes: "", nombreCientifico: "" });
const labels = { pendiente: "En revisión", aprobado: "Aprobada", rechazado: "Rechazada" };

export default function EditorPublicaciones({ currentUser, onDirtyChange = () => {} }) {
  const { listings = {} } = useContent();
  const [entries, setEntries] = React.useState([]), [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(""), [notice, setNotice] = React.useState("");
  const [moduleKey, setModule] = React.useState("gastronomia"), [form, setForm] = React.useState(blank);
  const [editing, setEditing] = React.useState(null), [file, setFile] = React.useState(null);
  const [busy, setBusy] = React.useState(false), [dirty, setDirty] = React.useState(false);
  const [status, setStatus] = React.useState("todos"), [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(0), [refresh, setRefresh] = React.useState(0);
  const [cursor, setCursor] = React.useState(null), [nextCursor, setNextCursor] = React.useState(null), cursors = React.useRef([]);
  const [stage, setStage] = React.useState("");
  const attempt = React.useRef(null), formRef = React.useRef(null), inFlight = React.useRef(false);
  const locked = busy || !!attempt.current;
  const uid = currentUser?.uid;
  React.useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  React.useEffect(() => {
    if (!uid) return;
    let disposed = false, unsubscribe, liveVersion = 0;
    setLoading(true); setError("");
    const accept = value => { if (!disposed) { setEntries(submissionRows(value)); setLoading(false); } };
    unsubscribe = onSnapshot(query(collection(db, "editorSubmissions", uid, "submissions"), ...(status === "todos" ? [] : [where("estado", "==", status)]), orderBy("createdAt", "desc"), limit(20)), snapshot => {
      if (disposed) return;
      liveVersion += 1;
      const latest = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, pendingId: doc.id }));
      if (!cursor) { accept(latest); setNextCursor(latest.length === 20 ? latest.at(-1).pendingId : null); }
      else setEntries(current => current.map(entry => latest.find(update => update.pendingId === entry.pendingId) || entry).filter(entry => status === "todos" || entry.estado === status));
    }, () => {
      if (!disposed) setError("No se pudo conectar el historial en tiempo real. Pulsa Actualizar para comprobar tus envíos.");
    });
    async function loadPage() {
      const version = liveVersion;
      try { const result = await callBackend("editorListSubmissions", { limit: 20, ...(status !== "todos" ? { estado: status } : {}), ...(cursor ? { cursor } : {}) }); if (!disposed) { if (cursor || version === liveVersion) accept(result.data?.entries || []); setNextCursor(result.data?.nextCursor || null); } }
      catch { if (!disposed) { setLoading(false); setError("No se pudo consultar tu historial. Tu formulario permanece aquí; vuelve a intentarlo con Actualizar."); } }
    }
    void loadPage();
    return () => { disposed = true; unsubscribe?.(); };
  }, [uid, refresh, cursor, status]);
  const reset = () => { setForm(blank()); setEditing(null); setFile(null); attempt.current = null; setDirty(false); setError(""); setStage(""); };
  const update = (key, value) => { setForm(old => ({ ...old, [key]: value })); setDirty(true); setError(""); };
  const ownPublished = EDITOR_MODULES.flatMap(([nodeKey]) => Object.entries(listings[nodeKey] || {}).filter(([, item]) => item.ownerUid === uid).map(([id, item]) => ({ nodeKey, targetId: id, data: item, estado: "aprobado" })));
  const edit = async entry => {
    if (busy || dirty || attempt.current) { setError("Termina el envío actual o descarta el formulario antes de abrir otra publicación."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const current = await readPublicationDraft({ nodeKey: entry.nodeKey, kind: "listing", id: entry.targetId });
      const value = entry.data || entry.itemData || current.data || {};
      setModule(entry.nodeKey); setEditing({ ...entry, base: current, previous: value });
      setForm({ ...blank(), ...Object.fromEntries(Object.keys(blank()).map(key => [key, String(value[key] ?? "")])), nombre: value.nombre || value.titulo || value.cooperativa || "" });
      setDirty(false); setFile(null); attempt.current = null; formRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    } catch (failure) { setError(publicationErrorMessage(failure, "No se pudo abrir la publicación. Vuelve a intentarlo.")); }
    finally { setBusy(false); }
  };
  const submit = async event => {
    event.preventDefault();
    if (inFlight.current) return;
    if (navigator.onLine === false) { setError("Necesitas conexión para enviar desde la web. El formulario se conserva mientras esta página siga abierta."); return; }
    inFlight.current = true; setBusy(true); setError(""); setNotice("");
    try {
      if (!attempt.current) {
        const itemData = listingFormData(form, moduleKey, editing?.previous);
        const targetId = editing?.targetId || `web-${crypto.randomUUID()}`;
        const base = editing?.base || await readPublicationDraft({ nodeKey: moduleKey, kind: "listing", id: targetId });
        attempt.current = { nodeKey: moduleKey, kind: "listing", id: targetId, expectedRevision: base.revision, submissionId: `web-${crypto.randomUUID()}`, itemData, file, assetKey: publicationAssetKey(targetId) };
      }
      const active = attempt.current;
      if (active.file && !active.uploaded) {
        setStage("Comprimiendo y subiendo la imagen…");
        const images = await uploadImage(active.file, active.nodeKey, active.assetKey);
        active.itemData = { ...active.itemData, imagen: images.image, thumbnail: images.thumbnail }; active.uploaded = true;
      }
      setStage("Confirmando el recibo de revisión…");
      const { file: ignored, assetKey: ignoredKey, uploaded: ignoredFlag, invoked: ignoredInvoked, ...payload } = active;
      active.invoked = true;
      const result = await callBackend("adminUpsertContent", payload);
      const receipt = submissionReceipt(result.data, active.submissionId);
      reset(); setNotice(`Envío confirmado · ${receipt.pendingId}. Estado: ${labels[receipt.estado || receipt.status] || receipt.estado}.`); setRefresh(count => count + 1);
    } catch (failure) {
      const recoverable = !["functions/invalid-argument", "functions/permission-denied", "functions/aborted", "invalid-argument", "permission-denied", "aborted"].includes(failure?.code);
      if (!recoverable || !attempt.current?.invoked) attempt.current = null;
      setError(publicationErrorMessage(failure, "No se pudo confirmar el envío. Conservamos el formulario y el adjunto para reintentar con el mismo identificador."));
    } finally { setBusy(false); inFlight.current = false; setStage(""); }
  };
  const rows = filterSubmissions(entries, status, search), visible = rows;
  if (currentUser?.role !== "editor" || currentUser?.active === false) return <p className="admin-readonly-note">Este espacio es para una cuenta de editor activa. La administración publica desde las secciones del portal.</p>;
  return <div className="editor-workspace">
    <header className="editor-workspace-heading"><h2>Mis publicaciones</h2><p>Prepara una publicación y envíala a revisión. La versión pública cambia cuando administración aprueba el envío.</p></header>
    {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
    {notice && <div className="admin-alert admin-alert-success" role="status">{notice}</div>}
    <div className="editor-workspace-columns">
      <section className="admin-table-card editor-compose" ref={formRef} aria-labelledby="editor-compose-heading">
        <div className="admin-table-header"><h3 id="editor-compose-heading">{editing ? "Editar mi publicación" : "Nueva publicación"}</h3></div>
        <form onSubmit={submit} className="editor-compose-form">
          <fieldset disabled={locked}><legend className="sr-only">Datos de la publicación</legend>
            <label className="modal-field">Categoría<PromoSelect value={moduleKey} disabled={!!editing} onChange={event => { setModule(event.target.value); setDirty(true); }}>{EDITOR_MODULES.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</PromoSelect></label>
            <label className="modal-field">Nombre<input required maxLength={180} value={form.nombre} onChange={event => update("nombre", event.target.value)} /></label>
            <label className="modal-field">Descripción<textarea required rows={5} maxLength={6000} value={form.descripcion} onChange={event => update("descripcion", event.target.value)} /></label>
            {moduleKey === "gastronomia" && <label className="modal-field">Ingredientes (opcional)<textarea rows={3} maxLength={2000} value={form.ingredientes} onChange={event => update("ingredientes", event.target.value)} /></label>}
            {moduleKey === "floraFauna" && <label className="modal-field">Nombre científico (opcional)<input maxLength={180} value={form.nombreCientifico} onChange={event => update("nombreCientifico", event.target.value)} /></label>}
            <div className="editor-fields-pair"><label className="modal-field">Isla o zona<input maxLength={120} value={form.isla} onChange={event => update("isla", event.target.value)} /></label><label className="modal-field">Ubicación<input maxLength={300} value={form.ubicacion} onChange={event => update("ubicacion", event.target.value)} /></label></div>
            <label className="modal-field">Contacto público (opcional)<input maxLength={180} value={form.contacto} onChange={event => update("contacto", event.target.value)} /></label>
            {moduleKey === "hospedajes" && <label className="modal-field">Precio por noche en USD (opcional)<input inputMode="decimal" value={form.precio} onChange={event => update("precio", event.target.value)} placeholder="25.50" /></label>}
            <details className="editor-coordinate-fields"><summary>Ubicación en el mapa (opcional)</summary><p>Introduce ambas coordenadas para que el punto aparezca en el mapa.</p><div className="editor-fields-pair"><label className="modal-field">Latitud<input inputMode="decimal" value={form.lat} onChange={event => update("lat", event.target.value)} /></label><label className="modal-field">Longitud<input inputMode="decimal" value={form.lng} onChange={event => update("lng", event.target.value)} /></label></div></details>
            <AdminImageField label="Fotografía (opcional)" value={form.imagen} selectedFile={file} onUrlChange={value => update("imagen", value)} onFileChange={value => { setFile(value); setDirty(true); }} />
            <p className="editor-form-help">La foto se comprime antes de subir. No incluyas documentos ni información privada en el contenido público.</p>
          </fieldset>
          {attempt.current && !busy && <p className="admin-readonly-note">Hay un envío por confirmar. Reintenta con el mismo identificador para evitar duplicados. El formulario se desbloqueará al recibir la confirmación.</p>}
          <div className="editor-compose-actions"><button className="btn btn-primary" disabled={busy} type="submit">{busy ? stage || "Preparando envío…" : attempt.current ? "Reintentar y confirmar" : "Enviar a revisión"}</button><button className="btn btn-outline" type="button" disabled={busy || !!attempt.current} onClick={reset}>{editing ? "Cerrar edición" : "Descartar formulario"}</button></div>
          {editing && <p className="editor-form-help">ID público: {editing.targetId}. La versión aprobada actual permanece visible durante la revisión.</p>}
        </form>
      </section>
      <section className="editor-submission-history" aria-labelledby="editor-history-heading">
        <div className="editor-history-heading"><h3 id="editor-history-heading">Historial de envíos</h3><button className="btn btn-outline" type="button" onClick={() => setRefresh(count => count + 1)} disabled={loading}>Actualizar</button></div>
        <div className="editor-history-filters"><label>Estado<PromoSelect value={status} onChange={event => { setStatus(event.target.value); setPage(0); setCursor(null); cursors.current = []; }}><option value="todos">Todos los estados</option><option value="pendiente">En revisión</option><option value="aprobado">Aprobadas</option><option value="rechazado">Rechazadas</option></PromoSelect></label><label>Buscar en esta página<input type="search" placeholder="Nombre o código de envío" value={search} onChange={event => setSearch(event.target.value)} /></label></div>
        {loading ? <p role="status">Cargando tus envíos…</p> : !rows.length ? <div className="admin-empty-state"><h4>{entries.length ? "No hay coincidencias" : "Tu primera publicación empieza aquí"}</h4><p>{entries.length ? "Cambia el estado o el texto de búsqueda." : "Completa el formulario. Aquí podrás seguir la revisión y consultar el motivo de una decisión."}</p></div> : <ol className="editor-submission-list">{visible.map(entry => <li key={entry.pendingId || entry.id}><div className="editor-submission-title"><strong>{submissionTitle(entry)}</strong><span className={`badge ${submissionState(entry) === "aprobado" ? "badge-ocean" : "badge-gold"}`}>{labels[submissionState(entry)] || submissionState(entry)}</span></div><p>{EDITOR_MODULES.find(([key]) => key === entry.nodeKey)?.[1] || entry.nodeKey} · {new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(new Date(Number(entry.createdAt || entry.submittedAt || 0)))}</p><small>Envío: {entry.pendingId || entry.id}<br />Publicación: {entry.targetId}</small>{submissionReason(entry) && <p className="editor-rejection-reason"><strong>Motivo:</strong> {submissionReason(entry)}</p>}{submissionState(entry) !== "pendiente" && <button type="button" className="btn btn-outline" disabled={busy || dirty || !!attempt.current} onClick={() => edit(entry)}>{submissionState(entry) === "rechazado" ? "Corregir y reenviar" : "Editar publicación"}</button>}</li>)}</ol>}
        {(cursor || nextCursor) && <nav className="editor-pagination" aria-label="Páginas de envíos"><button className="btn btn-outline" disabled={loading || !page} onClick={() => { setCursor(cursors.current.pop() || null); setPage(value => value - 1); }}>Anterior</button><span>Página {page + 1}</span><button className="btn btn-outline" disabled={loading || !nextCursor} onClick={() => { cursors.current.push(cursor); setCursor(nextCursor); setPage(value => value + 1); }}>Siguiente</button></nav>}
        {!!ownPublished.length && <details className="editor-own-published"><summary>Mis publicaciones aprobadas ({ownPublished.length})</summary>{ownPublished.map(entry => <div key={`${entry.nodeKey}-${entry.targetId}`}><span>{submissionTitle(entry)}</span><button className="btn btn-outline" disabled={busy || dirty || !!attempt.current} onClick={() => edit(entry)}>Editar</button></div>)}</details>}
      </section>
    </div>
  </div>;
}
