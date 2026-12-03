import PromoSelect from "./PromoSelect.jsx";
import "./PublicationTools.css";
import React from "../vendor/react.js";
import { m as ClockIcon, ot as RefreshIcon, tt as SearchIcon, ct as CloseIcon, r as ArrowRightIcon, n as ArrowLeftIcon, ht as ChevronIcon, f as CheckIcon, dt as ShieldIcon } from "../vendor/ui-vendor-C4Gx9-_f.js";
import { callBackend } from "../recovered/App.jsx";
import { publicationTarget, publicationDate, publicationAction, publicationNodeLabel, publicationErrorMessage, summarizePublicationChanges } from "../lib/publicationState.js";

const actionOptions = ["Publicación", "Restauración", "Eliminación", "Aprobación editorial", "Cambio de orden"];
const fieldLabels = {
  nombre: "Nombre", titulo: "Título", title: "Título", name: "Nombre", nombrecomun: "Nombre común", cooperativa: "Cooperativa",
  descripcion: "Descripción", description: "Descripción", sub: "Subtítulo", subtitulo: "Subtítulo", subtitle: "Subtítulo", resumen: "Resumen", summary: "Resumen",
  contenido: "Contenido", content: "Contenido", detalle: "Detalle", intro: "Introducción", tag: "Etiqueta", cta: "Texto del botón", ctato: "Destino del botón",
  imagen: "Imagen", image: "Imagen", bg: "Imagen de portada", url: "Imagen", thumbnail: "Miniatura", card: "Imagen de tarjeta", small: "Imagen pequeña", wide: "Imagen panorámica",
  active: "Visibilidad", activo: "Visibilidad", estado: "Estado", status: "Estado", order: "Orden", orden: "Orden", id: "Identificador",
  isla: "Isla", island: "Isla", ubicacion: "Ubicación", location: "Ubicación", lat: "Latitud", lng: "Longitud", direccion: "Dirección", address: "Dirección",
  contacto: "Contacto", telefono: "Teléfono", email: "Correo", fecha: "Fecha", date: "Fecha", categoria: "Categoría", tipo: "Tipo", tarifa: "Tarifa", precio: "Precio", mapsurl: "Enlace de Google Maps",
  servicios: "Servicios", horario: "Horario", frecuencia: "Frecuencia", duracion: "Duración", ruta: "Recorrido", puntosalida: "Punto de salida", puntollegada: "Punto de llegada",
  createdat: "Fecha de creación", updatedat: "Última actualización", owneruid: "Propietario", updatedbyuid: "Autor del cambio",
};
const contextLabels = { jambeli: "Jambelí", sanGregorio: "San Gregorio", costaRica: "Costa Rica", santaClara: "Santa Clara", flora: "Flora", fauna: "Fauna", patrimonio: "Patrimonio", manifestaciones: "Manifestación cultural", portada: "Portada", rutas: "Rutas", consejos: "Consejos" };
const imageFields = new Set(["imagen", "image", "imageurl", "bg", "url", "thumbnail", "card", "small", "wide", "foto", "photo", "cover", "heroimage"]);
const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const actionTone = action => /restaur/i.test(action) ? "restore" : /elimina/i.test(action) ? "delete" : /aproba/i.test(action) ? "approve" : "publish";
const initials = name => String(name || "Usuario").trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
const actorLabel = entry => entry.actorName || "Usuario del equipo";
function timeLabel(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("es-EC", { hour: "2-digit", minute: "2-digit" }).format(date) : "—";
}
function dayLabel(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Fecha no disponible";
  const today = new Date(), yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Hoy";
  if (date.toDateString() === yesterday.toDateString()) return "Ayer";
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "long", year: date.getFullYear() === today.getFullYear() ? undefined : "numeric" }).format(date);
}
function fieldPresentation(path) {
  const segments = path.split("."), field = segments.at(-1), lower = field.toLowerCase();
  const label = fieldLabels[lower] || (/^\d+$/.test(field) ? `Elemento ${Number(field) + 1}` : /^[a-zA-ZáéíóúñÁÉÍÓÚÑ]{2,30}$/.test(field) ? field.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, letter => letter.toUpperCase()) : "Campo modificado");
  const translationIndex = segments.indexOf("translations"), contexts = [];
  if (translationIndex !== -1) contexts.push({ es: "Español", en: "Inglés", pt: "Portugués" }[segments[translationIndex + 1]] || "Traducción");
  for (const part of segments.slice(0, -1)) {
    if (contextLabels[part]) contexts.push(contextLabels[part]);
    else if (/^\d+$/.test(part)) contexts.push(`Elemento ${Number(part) + 1}`);
  }
  return { label, context: [...new Set(contexts)].join(" · "), isImage: imageFields.has(lower) };
}
function readableValue(value) {
  if (!/<\/?(?:p|div|br|strong|em|b|a|ul|ol|li|span)\b/i.test(value)) return value;
  return value.replace(/<br\s*\/?\s*>/gi, "\n").replace(/<\/(?:p|div|li)>/gi, "\n").replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').trim();
}
function safeImageUrl(value) {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : null; }
  catch { return null; }
}
function DiffValue({ value, image, side }) {
  const [failed, setFailed] = React.useState(false), url = image ? safeImageUrl(value) : null;
  React.useEffect(() => setFailed(false), [url]);
  if (url) return <div className="publication-image-value">
    {!failed ? <img src={url} alt={side === "before" ? "Imagen anterior al cambio" : "Imagen después del cambio"} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : <span className="publication-image-unavailable">Imagen no disponible</span>}
    <a href={url} target="_blank" rel="noopener noreferrer">Abrir imagen <ArrowRightIcon aria-hidden="true" /></a>
  </div>;
  return <p className={`publication-value${value === "Sin contenido" ? " publication-value--empty" : ""}`}>{readableValue(value)}</p>;
}
function trapFocus(event, element) {
  if (event.key !== "Tab") return;
  const controls = Array.from(element?.querySelectorAll("button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), summary, [tabindex='0']") || []).filter(control => control.getClientRects().length > 0);
  if (!controls.length) { event.preventDefault(); return; }
  const first = controls[0], last = controls.at(-1);
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}
function isolateDialog(element) {
  const siblings = [];
  for (let branch = element?.parentElement; branch?.parentElement && branch !== document.body; branch = branch.parentElement) {
    for (const sibling of branch.parentElement.children) {
      if (sibling !== branch && !sibling.inert) { sibling.inert = true; siblings.push(sibling); }
    }
  }
  return () => { for (const sibling of siblings) sibling.inert = false; };
}

export default function PublicationHistory({ nodeKey, kind, id, title = "Historial de publicaciones", canRestore = true, hasUnsavedChanges = false, onRestored }) {
  const [open, setOpen] = React.useState(!nodeKey), [entries, setEntries] = React.useState([]);
  const [loading, setLoading] = React.useState(false), [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(""), [message, setMessage] = React.useState("");
  const [selected, setSelected] = React.useState(null), [pendingRestore, setPendingRestore] = React.useState(null);
  const [query, setQuery] = React.useState(""), [sectionFilter, setSectionFilter] = React.useState(""), [actionFilter, setActionFilter] = React.useState("");
  const [page, setPage] = React.useState(0);
  const historyRoot = React.useRef(null), restoreCancel = React.useRef(null), restoreDialog = React.useRef(null), drawer = React.useRef(null), drawerClose = React.useRef(null);
  const requestId = React.useRef(0), busyRef = React.useRef(false), pendingRef = React.useRef(null), inspectTrigger = React.useRef(null);
  busyRef.current = busy; pendingRef.current = pendingRestore;
  const instanceId = React.useId();
  const target = React.useMemo(() => ({ ...(nodeKey ? { nodeKey } : {}), ...(kind ? { kind } : {}), ...(id ? { id } : {}) }), [nodeKey, kind, id]);
  React.useEffect(() => {
    if (!selected) return;
    const previousFocus = inspectTrigger.current || document.activeElement, previousOverflow = document.body.style.overflow;
    inspectTrigger.current = null;
    const releaseBackground = isolateDialog(drawer.current);
    const main = historyRoot.current?.closest(".admin-main"), previousMainOverflow = main?.style.overflow;
    document.body.style.overflow = "hidden"; if (main) main.style.overflow = "hidden";
    drawerClose.current?.focus();
    const handleKey = event => {
      if (pendingRef.current) return;
      if (event.key === "Escape" && !busyRef.current) { event.preventDefault(); setSelected(null); }
      trapFocus(event, drawer.current);
    };
    document.addEventListener("keydown", handleKey);
    return () => { releaseBackground(); document.body.style.overflow = previousOverflow; if (main) main.style.overflow = previousMainOverflow; document.removeEventListener("keydown", handleKey); if (previousFocus?.isConnected) previousFocus.focus?.(); };
  }, [!!selected]);
  React.useEffect(() => {
    if (!pendingRestore) return;
    const previousFocus = document.activeElement;
    const releaseBackground = isolateDialog(restoreDialog.current);
    restoreCancel.current?.focus();
    const handleKey = event => {
      if (event.key === "Escape" && !busyRef.current) { event.preventDefault(); setPendingRestore(null); }
      trapFocus(event, restoreDialog.current);
    };
    document.addEventListener("keydown", handleKey);
    return () => { releaseBackground(); document.removeEventListener("keydown", handleKey); if (previousFocus?.isConnected) previousFocus.focus?.(); };
  }, [!!pendingRestore]);
  const load = React.useCallback(async () => {
    const request = ++requestId.current;
    setLoading(true); setError("");
    try {
      const response = (await callBackend("adminListContentHistory", { ...target, limit: 100 })).data;
      if (request === requestId.current) { setEntries(response.entries || []); setPage(0); }
    } catch (failure) { if (request === requestId.current) setError(publicationErrorMessage(failure, "No se pudo cargar el historial.")); }
    finally { if (request === requestId.current) setLoading(false); }
  }, [target]);
  React.useEffect(() => { if (open) load(); return () => { requestId.current += 1; }; }, [open, load]);
  React.useEffect(() => setPage(0), [query, sectionFilter, actionFilter]);
  const inspect = async (entry, trigger) => {
    inspectTrigger.current = trigger;
    setBusy(true); setError(""); setMessage("");
    try {
      const state = (await callBackend("adminGetContentVersion", { ...publicationTarget(entry), versionId: entry.versionId })).data;
      setSelected({ ...state, target: publicationTarget(entry) });
    } catch (failure) { setError(publicationErrorMessage(failure, "No se pudo abrir esta versión.")); }
    finally { setBusy(false); }
  };
  const restore = async restorePoint => {
    if (!selected || busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await callBackend("adminRestoreContentVersion", { ...selected.target, versionId: selected.version.versionId, restorePoint, expectedRevision: selected.revision });
      setSelected(null); setMessage("Contenido restaurado. El cambio quedó guardado como una nueva versión.");
      await onRestored?.(); await load();
    } catch (failure) { setError(publicationErrorMessage(failure, "No se pudo restaurar esta versión.")); }
    finally { setBusy(false); setPendingRestore(null); }
  };
  const clearFilters = () => { setQuery(""); setSectionFilter(""); setActionFilter(""); setPage(0); };
  const filtered = React.useMemo(() => entries.filter(entry => (!sectionFilter || entry.nodeKey === sectionFilter) && (!actionFilter || publicationAction(entry.action) === actionFilter) && (!query.trim() || normalize([publicationNodeLabel(entry.nodeKey), publicationAction(entry.action), entry.actorName, entry.actorUid, entry.id, publicationDate(entry.createdAt)].join(" ")).includes(normalize(query.trim())))), [entries, query, sectionFilter, actionFilter]);
  const sections = [...new Set(entries.map(entry => entry.nodeKey))].sort((left, right) => publicationNodeLabel(left).localeCompare(publicationNodeLabel(right), "es"));
  const pageSize = 20, pageCount = Math.max(1, Math.ceil(filtered.length / pageSize)), activePage = Math.min(page, pageCount - 1);
  const pageEntries = filtered.slice(activePage * pageSize, (activePage + 1) * pageSize);
  const comparison = selected ? summarizePublicationChanges(selected.version.before, selected.version.after) : null;
  const selectedAction = selected ? publicationAction(selected.version.action) : "";
  const hasFilters = !!(query || sectionFilter || actionFilter);
  const embeddedTitle = title === "Historial de publicaciones" ? "Historial de cambios" : title;
  let lastDay = "";

  return <section ref={historyRoot} className={`publication-history${nodeKey ? " publication-history--embedded" : ""}${open ? " is-open" : ""}`} aria-label={nodeKey ? embeddedTitle : title}>
    {nodeKey ? <header className="publication-embedded-header">
      <span className="publication-embedded-icon" aria-hidden="true"><ClockIcon /></span>
      <div className="publication-embedded-heading"><h2 id={`${instanceId}-title`}>{embeddedTitle}</h2><p>Consulta y recupera versiones de esta sección.</p></div>
      <button type="button" className="publication-button publication-embedded-toggle" disabled={busy} aria-expanded={open} aria-controls={`${instanceId}-activity`} onClick={() => setOpen(!open)}><span>{open ? "Ocultar historial" : "Ver historial"}</span><ChevronIcon className={open ? "publication-chevron--open" : ""} aria-hidden="true" /></button>
    </header> : <header className="publication-history-header">
      <div className="publication-history-heading"><span className="publication-eyebrow">Registro de actividad</span><h2>Actividad reciente</h2><p>Revisa cada publicación y recupera versiones anteriores.</p></div>
      <div className="publication-tools-actions"><button type="button" className="publication-button publication-button--secondary" disabled={loading || busy} onClick={load}><RefreshIcon className={loading ? "publication-spin" : ""} aria-hidden="true" />Actualizar historial</button></div>
    </header>}
    {open && <div id={`${instanceId}-activity`} className="publication-activity-surface">
      {nodeKey ? <div className="publication-embedded-toolbar"><p>Versiones de <strong>{publicationNodeLabel(nodeKey)}</strong></p><button type="button" className="publication-button publication-button--secondary" disabled={loading || busy} onClick={load}><RefreshIcon className={loading ? "publication-spin" : ""} aria-hidden="true" />Actualizar historial</button></div> : <div className="publication-summary" aria-label="Resumen del historial"><div><strong>{entries.length}</strong><span>movimientos disponibles</span></div><div><strong>{sections.length}</strong><span>{sections.length === 1 ? "sección" : "secciones"}</span></div><div><strong>{entries.filter(entry => /restore/i.test(entry.action)).length}</strong><span>restauraciones</span></div></div>}
      <div className="publication-filterbar">
        <label className="publication-search"><SearchIcon aria-hidden="true" /><span className="publication-sr-only">Buscar en el historial</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar sección o persona…" /></label>
        {!nodeKey && <label className="publication-filter-select"><span className="publication-sr-only">Filtrar por sección</span><PromoSelect aria-label="Filtrar por sección" value={sectionFilter} onChange={event => setSectionFilter(event.target.value)}><option value="">Todas las secciones</option>{sections.map(section => <option key={section} value={section}>{publicationNodeLabel(section)}</option>)}</PromoSelect></label>}
        <label className="publication-filter-select"><span className="publication-sr-only">Filtrar por acción</span><PromoSelect aria-label="Filtrar por acción" value={actionFilter} onChange={event => setActionFilter(event.target.value)}><option value="">Todas las acciones</option>{actionOptions.map(action => <option key={action} value={action}>{action}</option>)}</PromoSelect></label>
        {hasFilters && <button type="button" className="publication-button publication-button--quiet publication-clear" onClick={clearFilters}>Limpiar</button>}
      </div>
      {error && !selected && <div className="publication-notice publication-notice--error" role="alert">{error}</div>}
      {message && <div className="publication-notice publication-notice--success" role="status"><CheckIcon aria-hidden="true" />{message}</div>}
      <div className="publication-results-caption"><span role="status">{filtered.length} {filtered.length === 1 ? `movimiento ${hasFilters ? "encontrado" : "disponible"}` : `movimientos ${hasFilters ? "encontrados" : "disponibles"}`}</span><span>Más recientes primero</span></div>
      {loading ? <div className="publication-loading" role="status"><RefreshIcon className="publication-spin" aria-hidden="true" /><span>Cargando actividad…</span></div> : pageEntries.length ? <div className="publication-activity-list">
        {pageEntries.map(entry => {
          const day = dayLabel(entry.createdAt), showDay = day !== lastDay, action = publicationAction(entry.action), entryDate = new Date(entry.createdAt);
          lastDay = day;
          return <React.Fragment key={entry.versionId}>
            {showDay && <h3 className="publication-day-label">{day}</h3>}
            <button type="button" className={`publication-activity-row${selected?.version.versionId === entry.versionId ? " is-selected" : ""}`} disabled={busy} aria-label={`${action} en ${publicationNodeLabel(entry.nodeKey)}, ${publicationDate(entry.createdAt)}, por ${actorLabel(entry)}. Ver cambios`} onClick={event => inspect(entry, event.currentTarget)}>
              <span className="publication-avatar" aria-hidden="true">{initials(actorLabel(entry))}</span>
              <span className="publication-activity-copy"><strong>{publicationNodeLabel(entry.nodeKey)}</strong><span>{actorLabel(entry)}<i aria-hidden="true">·</i>{entry.kind === "section" ? "Sección completa" : entry.kind === "listing" ? "Publicación editorial" : "Publicación"}</span></span>
              <span className={`publication-action publication-action--${actionTone(action)}`}>{action}</span><time className="publication-row-time" dateTime={Number.isFinite(entryDate.getTime()) ? entryDate.toISOString() : undefined}>{timeLabel(entry.createdAt)}</time><ArrowRightIcon className="publication-row-arrow" aria-hidden="true" />
            </button>
          </React.Fragment>;
        })}
      </div> : <div className="publication-empty"><span className="publication-empty-icon">{hasFilters ? <SearchIcon aria-hidden="true" /> : <ClockIcon aria-hidden="true" />}</span><h3>{hasFilters ? "No hay movimientos con estos filtros" : "El historial empieza con tu próximo cambio"}</h3><p>{hasFilters ? "Prueba otra sección, acción o nombre de persona." : "Las publicaciones, eliminaciones y restauraciones que realices aparecerán aquí."}</p>{hasFilters && <button type="button" className="publication-button publication-button--secondary" onClick={clearFilters}>Limpiar filtros</button>}</div>}
      {!loading && filtered.length > 0 && <nav className="publication-pagination" aria-label="Paginación del historial"><span>Mostrando {activePage * pageSize + 1}–{Math.min((activePage + 1) * pageSize, filtered.length)} de {filtered.length}</span><div className="publication-tools-actions"><button type="button" className="publication-button publication-button--secondary" disabled={busy || activePage === 0} onClick={() => setPage(activePage - 1)}><ArrowLeftIcon aria-hidden="true" />Anterior</button><span className="publication-page-position" aria-label={`Página ${activePage + 1} de ${pageCount}`}>{activePage + 1}<span>/ {pageCount}</span></span><button type="button" className="publication-button publication-button--secondary" disabled={busy || activePage + 1 >= pageCount} onClick={() => setPage(activePage + 1)}>Siguiente<ArrowRightIcon aria-hidden="true" /></button></div></nav>}
      <details className="publication-retention"><summary><ShieldIcon aria-hidden="true" />Acerca de este historial<ChevronIcon aria-hidden="true" /></summary><p>Se conservan hasta 20 cambios por sección o publicación y los 100 más recientes del sitio, sujetos al límite de almacenamiento. Las versiones antiguas pueden caducar. Este registro comienza al activar el historial y no reemplaza una copia de seguridad.</p></details>
    </div>}

    {selected && <div className="publication-drawer-overlay" onClick={() => { if (!busy) setSelected(null); }}>
      <section ref={drawer} className="publication-drawer" role="dialog" aria-modal="true" aria-labelledby={`${instanceId}-comparison-title`} aria-describedby={`${instanceId}-comparison-description`} onClick={event => event.stopPropagation()}>
        <header className="publication-drawer-header"><div><span className="publication-eyebrow">Detalle del movimiento</span><h2 id={`${instanceId}-comparison-title`}>{publicationNodeLabel(selected.target.nodeKey)}</h2></div><button ref={drawerClose} type="button" className="publication-icon-button" disabled={busy} aria-label="Cerrar comparación" onClick={() => setSelected(null)}><CloseIcon aria-hidden="true" /></button></header>
        <div className="publication-drawer-body">
          <div className="publication-inspector-meta"><span className="publication-avatar" aria-hidden="true">{initials(actorLabel(selected.version))}</span><div><strong>{actorLabel(selected.version)}</strong><span>{publicationDate(selected.version.createdAt)}</span></div><span className={`publication-action publication-action--${actionTone(selectedAction)}`}>{selectedAction}</span></div>
          <div className="publication-comparison-intro"><h3>{comparison.changes.length}{comparison.truncated ? "+" : ""} {comparison.changes.length === 1 ? "campo modificado" : "campos modificados"}</h3><p id={`${instanceId}-comparison-description`}>Compara el contenido antes y después de este movimiento.</p></div>
          {error && <div className="publication-notice publication-notice--error" role="alert">{error}</div>}
          <div className="publication-diff-list">{comparison.changes.map(change => {
            const field = fieldPresentation(change.path);
            return <article key={change.path} className="publication-diff-field"><header><h4>{field.label}</h4>{field.context && <span>{field.context}</span>}</header><div className="publication-diff-columns"><div className="publication-diff-side publication-diff-side--before"><span className="publication-diff-label">Antes</span><DiffValue value={change.before} image={field.isImage} side="before" /></div><div className="publication-diff-side publication-diff-side--after"><span className="publication-diff-label">Después</span><DiffValue value={change.after} image={field.isImage} side="after" /></div></div><details className="publication-field-path"><summary>Ver ubicación del campo</summary><code>{change.path}</code></details></article>;
          })}</div>
          {!comparison.changes.length && <div className="publication-empty publication-empty--small"><CheckIcon aria-hidden="true" /><h3>El contenido se mantuvo igual</h3><p>Ambos estados contienen los mismos valores.</p></div>}
          {comparison.truncated && <p className="publication-inspector-note">Se muestran los primeros 80 campos modificados. La restauración utiliza el estado completo.</p>}
          <details className="publication-record-details"><summary>Información del registro<ChevronIcon aria-hidden="true" /></summary><dl><div><dt>Sección</dt><dd>{publicationNodeLabel(selected.target.nodeKey)}</dd></div><div><dt>Alcance</dt><dd>{selected.target.kind === "section" ? "Sección completa" : "Publicación individual"}</dd></div>{selected.target.id && <div><dt>Publicación</dt><dd><code>{selected.target.id}</code></dd></div>}<div><dt>Versión</dt><dd><code>{selected.version.versionId}</code></dd></div><div><dt>Usuario</dt><dd><code>{selected.version.actorUid || "No disponible"}</code></dd></div></dl></details>
        </div>
        {canRestore && <footer className="publication-drawer-footer"><p><ShieldIcon aria-hidden="true" />La restauración se guardará como una nueva versión.</p><div className="publication-tools-actions"><button type="button" className="publication-button publication-button--secondary" disabled={busy} onClick={() => setPendingRestore("before")}>Restaurar estado anterior</button><button type="button" className="publication-button publication-button--primary" disabled={busy} onClick={() => setPendingRestore("after")}><RefreshIcon aria-hidden="true" />Restaurar esta versión</button></div></footer>}
      </section>
    </div>}
    {pendingRestore && selected && <div className="publication-confirm-overlay">
      <section ref={restoreDialog} className="publication-restore-dialog" role="alertdialog" aria-modal="true" aria-labelledby={`${instanceId}-restore-title`} aria-describedby={`${instanceId}-restore-description`}>
        <span className="publication-restore-mark"><RefreshIcon aria-hidden="true" /></span><span className="publication-eyebrow">Recuperar contenido</span><h2 id={`${instanceId}-restore-title`}>Confirmar restauración</h2>
        <p id={`${instanceId}-restore-description`}>{(pendingRestore === "before" ? selected.version.beforeExists : selected.version.afterExists) ? "Se publicará el contenido seleccionado y el estado actual quedará en el historial." : "Se retirará el contenido, tal como estaba en ese momento. El cambio quedará en el historial."}</p>
        <div className="publication-restore-summary"><strong>{publicationNodeLabel(selected.target.nodeKey)}</strong><span>{pendingRestore === "before" ? "Estado anterior al cambio" : "Estado posterior al cambio"}</span><small>{publicationDate(selected.version.createdAt)}</small></div>
        {hasUnsavedChanges && <div className="publication-notice publication-notice--warning">Tu borrador sin guardar se descartará al confirmar.</div>}
        <div className="publication-confirm-actions"><button ref={restoreCancel} type="button" className="publication-button publication-button--secondary" disabled={busy} onClick={() => setPendingRestore(null)}>Cancelar</button><button type="button" className="publication-button publication-button--primary" disabled={busy} onClick={() => restore(pendingRestore)}>{busy && <RefreshIcon className="publication-spin" aria-hidden="true" />}{busy ? "Restaurando…" : "Confirmar restauración"}</button></div>
      </section>
    </div>}
  </section>;
}
