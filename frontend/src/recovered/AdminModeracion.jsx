import React from "../vendor/react.js";
import AdminTable from "../components/AdminTable.jsx";
import PromoSelect from "../components/PromoSelect.jsx";
import { callBackend, loadRealtimeDatabase } from "./App.jsx";
import { db } from "./firestore.jsx";
import { collection, query, where, orderBy, startAfter, limit, onSnapshot } from "../vendor/index.esm-CNPPGjUx.js";
import { readPublicationDraft } from "../lib/publicationApi.js";
import { publicationErrorMessage } from "../lib/publicationState.js";
import { EDITOR_MODULES, submissionTitle, filterSubmissions, submissionRows } from "../lib/editorSubmissions.js";
import "../styles/editor-submissions.css";

export function DecisionDialog({ entry, action, busy, onCancel, onConfirm, isReview = false }) {
  const [reason, setReason] = React.useState("");
  const dialog = React.useRef(null), cancel = React.useRef(null), onClose = React.useRef(onCancel);
  const titleId = React.useId(); onClose.current = onCancel;
  React.useEffect(() => {
    const previous = document.activeElement; cancel.current?.focus();
    const handleKey = event => {
      if (event.key === "Escape") { event.preventDefault(); onClose.current(); }
      if (event.key !== "Tab") return;
      const controls = Array.from(dialog.current?.querySelectorAll("button:not([disabled]),textarea:not([disabled])") || []);
      if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0]?.focus(); }
    };
    document.addEventListener("keydown", handleKey);
    return () => { document.removeEventListener("keydown", handleKey); if (previous?.isConnected) previous.focus?.(); };
  }, []);
  const data = entry.data || {};
  return <div className="modal-overlay"><form ref={dialog} className="modal-box editor-decision-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} onSubmit={event => { event.preventDefault(); onConfirm(reason.trim()); }}>
    <h2 id={titleId}>{action === "view" ? "Detalle de la revisión" : action === "approve" ? "Revisar y publicar" : isReview ? "Rechazar reseña" : "Rechazar publicación"}</h2>
    <div className="editor-decision-preview">{data.imagen && <img src={data.imagen} alt={submissionTitle(entry)} />}<h3>{submissionTitle(entry)}</h3><p>{data.descripcion || data.description || "Sin descripción"}</p><small>Envío: {entry.id}{entry.targetId && <><br />Destino: {entry.targetId}</>}</small></div>
    {action === "view" ? <div><p>Estado: {{ aprobado: "Aprobada", rechazado: "Rechazada", pendiente: "En revisión" }[entry.estado] || entry.estado}</p>{entry.reason && <p><strong>Motivo:</strong> {entry.reason}</p>}</div> : action === "reject" ? <label>Motivo del rechazo<textarea required minLength={5} maxLength={isReview ? 500 : 1000} value={reason} onChange={event => setReason(event.target.value)} disabled={busy} placeholder="Explica el motivo de la decisión." /></label> : <p>Este envío será público en la web y la app. La decisión se guarda con su identificador; si el contenido cambió, se conservará la versión publicada.</p>}
    <div className="modal-actions"><button ref={cancel} className="btn btn-outline" type="button" disabled={busy} onClick={onCancel}>{action === "view" ? "Cerrar" : "Cancelar"}</button>{action !== "view" && <button className={`btn ${action === "reject" ? "btn-danger" : "btn-primary"}`} type="submit" disabled={busy || (action === "reject" && reason.trim().length < 5)}>{busy ? "Confirmando decisión…" : action === "approve" ? "Aprobar y publicar" : "Rechazar con motivo"}</button>}</div>
  </form></div>;
}

export default function AdminModeracion({ currentUser, onLivePreviewChange = () => {} }) {
  const [entries, setEntries] = React.useState([]), [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(""), [notice, setNotice] = React.useState("");
  const [selection, setSelection] = React.useState(null), [busy, setBusy] = React.useState(false);
  const [moduleKey, setModule] = React.useState("todos"), [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(0), [refresh, setRefresh] = React.useState(0);
  const [stateFilter, setStateFilter] = React.useState("pendiente"), [cursor, setCursor] = React.useState(null);
  const [lastDocument, setLastDocument] = React.useState(null), [hasMore, setHasMore] = React.useState(false), previousCursors = React.useRef([]);
  const inFlight = React.useRef(false);
  const isAdmin = currentUser?.role === "administrador" && currentUser?.active !== false;
  React.useEffect(() => {
    if (!isAdmin) { setLoading(false); return; }
    let disposed = false, unsubscribe; setLoading(true); setError("");
    if (stateFilter !== "pendiente") {
      unsubscribe = onSnapshot(query(collection(db, "adminSubmissionIndex"), ...(stateFilter === "todos" ? [] : [where("estado", "==", stateFilter)]), orderBy("createdAt", "desc"), ...(cursor ? [startAfter(cursor)] : []), limit(20)), snapshot => {
        if (!disposed) { setEntries(snapshot.docs.map(document => ({ ...document.data(), id: document.id, pendingId: document.id }))); setLastDocument(snapshot.docs.at(-1) || null); setHasMore(snapshot.size === 20); setLoading(false); }
      }, () => { if (!disposed) { setEntries([]); setLoading(false); setError("No se pudo consultar el historial administrativo. Comprueba la sesión y pulsa Reintentar."); } });
      return () => { disposed = true; unsubscribe?.(); };
    }
    loadRealtimeDatabase().then(({ rtdb, onValue, ref }) => {
      if (disposed) return;
      unsubscribe = onValue(ref(rtdb, "contentPending"), snapshot => { if (!disposed) { setEntries(submissionRows(snapshot.val()).filter(entry => entry.estado === "pendiente")); setLoading(false); } }, () => {
        if (!disposed) { setEntries([]); setLoading(false); setError("No se pudo leer la bandeja. Comprueba que tu cuenta está activa y tiene el rol administrativo actualizado. Después pulsa Reintentar."); }
      });
    }).catch(() => { if (!disposed) { setEntries([]); setLoading(false); setError("No se pudo conectar con la bandeja. Comprueba la conexión y pulsa Reintentar."); } });
    return () => { disposed = true; unsubscribe?.(); };
  }, [isAdmin, refresh, stateFilter, cursor]);
  React.useEffect(() => { onLivePreviewChange({ section: "moderacion", path: "/admin", title: `Publicaciones pendientes: ${entries.length}`, subtitle: "Bandeja compartida de web y app", body: "Revisa los envíos de los editores y registra una decisión.", status: "Moderación" }); }, [entries.length, onLivePreviewChange]);
  const decide = async reason => {
    if (inFlight.current || !selection) return;
    inFlight.current = true; setBusy(true); setError(""); setNotice("");
    try {
      const { entry, action } = selection;
      const payload = { pendingId: entry.id };
      if (action === "approve") payload.expectedRevision = (await readPublicationDraft({ nodeKey: entry.nodeKey, kind: entry.kind || "listing", id: entry.targetId })).revision;
      else payload.reason = reason;
      await callBackend(action === "approve" ? "aprobarPublicacion" : "rechazarPublicacion", payload);
      setNotice(action === "approve" ? `Publicación aprobada. El envío ${entry.id} ya puede consultarse en el historial del editor.` : `Rechazo registrado. El editor puede consultar el motivo del envío ${entry.id}.`);
      setSelection(null);
    } catch (failure) { setError(publicationErrorMessage(failure, "No se pudo confirmar la decisión. La solicitud permanece en la bandeja; vuelve a intentarlo.")); }
    finally { setBusy(false); inFlight.current = false; }
  };
  const rows = filterSubmissions(entries, stateFilter, search).filter(entry => moduleKey === "todos" || moduleKey === entry.nodeKey);
  const visible = stateFilter === "pendiente" ? rows.slice(page * 20, (page + 1) * 20) : rows;
  if (!isAdmin) return <div className="admin-readonly-note">La moderación está reservada a administradores activos. Consulta tus envíos en Mis publicaciones.</div>;
  return <section className="admin-table-card admin-table-card-spaced">
    <div className="admin-table-header"><div><h2>Publicaciones y revisiones</h2><p>Bandeja e historial compartidos de la web y la aplicación móvil.</p></div><button className="btn btn-outline" onClick={() => setRefresh(value => value + 1)} disabled={loading}>Reintentar</button></div>
    <div className="editor-history-filters" style={{ padding: "20px 24px 0" }}><label>Estado<PromoSelect value={stateFilter} onChange={event => { setStateFilter(event.target.value); setPage(0); setCursor(null); previousCursors.current = []; setEntries([]); setSelection(null); }}><option value="pendiente">En revisión</option><option value="aprobado">Aprobadas</option><option value="rechazado">Rechazadas</option><option value="todos">Todos los estados</option></PromoSelect></label></div>
    {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}{notice && <div className="admin-alert admin-alert-success" role="status">{notice}</div>}
    <div className="editor-history-filters" style={{ padding: "20px 24px 0" }}><label>Categoría<PromoSelect value={moduleKey} onChange={event => { setModule(event.target.value); setPage(0); }}><option value="todos">Todas las categorías</option>{EDITOR_MODULES.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</PromoSelect></label><label>Buscar<input type="search" value={search} placeholder="Nombre o identificador de envío" onChange={event => { setSearch(event.target.value); setPage(0); }} /></label></div>
    {loading ? <div className="admin-loading-state" role="status">Conectando con las revisiones…</div> : !rows.length ? <div className="admin-empty-state"><h3>{entries.length ? "Sin coincidencias" : "Sin publicaciones en este estado"}</h3><p>{entries.length ? "Cambia la categoría o la búsqueda." : "Las revisiones se mostrarán aquí cuando estén disponibles."}</p></div> : <AdminTable label="Publicaciones y revisiones" labels={["Categoría", "Publicación", "Tipo y estado", "Envío", "Acciones"]}><thead><tr><th>Categoría</th><th>Publicación</th><th>Tipo y estado</th><th>Envío</th><th>Acciones</th></tr></thead><tbody>{visible.map(entry => <tr key={entry.id}><td>{EDITOR_MODULES.find(([key]) => key === entry.nodeKey)?.[1] || entry.nodeKey}</td><td><strong>{submissionTitle(entry)}</strong><p>{String(entry.data?.descripcion || "").slice(0, 140)}</p></td><td><span className="badge badge-gold">{entry.isEdit ? "Edición" : "Nueva"}</span><p>{{ pendiente: "En revisión", aprobado: "Aprobada", rechazado: "Rechazada" }[entry.estado] || entry.estado}</p></td><td><small>{entry.id}</small></td><td>{entry.estado === "pendiente" ? <><button className="action-btn edit-btn" disabled={busy} onClick={() => setSelection({ entry, action: "approve" })}>Revisar y aprobar</button><button className="action-btn del-btn" disabled={busy} onClick={() => setSelection({ entry, action: "reject" })}>Rechazar</button></> : <button className="btn btn-outline" onClick={() => setSelection({ entry, action: "view" })}>Consultar decisión</button>}</td></tr>)}</tbody></AdminTable>}
    {(stateFilter === "pendiente" ? rows.length > 20 : page > 0 || hasMore) && <nav className="editor-pagination" aria-label="Páginas de moderación"><button className="btn btn-outline" disabled={!page || loading} onClick={() => { if (stateFilter !== "pendiente") setCursor(previousCursors.current.pop() || null); setPage(value => value - 1); }}>Anterior</button><span>Página {page + 1}</span><button className="btn btn-outline" disabled={loading || (stateFilter === "pendiente" ? (page + 1) * 20 >= rows.length : !hasMore)} onClick={() => { if (stateFilter !== "pendiente") { previousCursors.current.push(cursor); setCursor(lastDocument); } setPage(value => value + 1); }}>Siguiente</button></nav>}
    {selection && <DecisionDialog key={`${selection.entry.id}-${selection.action}`} {...selection} busy={busy} onCancel={() => { if (!busy) setSelection(null); }} onConfirm={decide} />}
  </section>;
}
