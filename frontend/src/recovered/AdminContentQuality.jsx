import PromoSelect from "../components/PromoSelect.jsx";
import "../styles/content-quality.css";
import { r as interop } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import { m as loadReact, r as Link } from "../vendor/react-vendor-Dn9scbJl.js";
import { c as CameraIcon, tt as SearchIcon, p as ReviewIcon, f as CheckIcon, r as ArrowRightIcon, n as ArrowLeftIcon, V as LocationIcon, W as TextIcon } from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useContent } from "./App.jsx";
import { QUALITY_MODULES, QUALITY_REASONS, buildContentQualityReport, filterContentQuality } from "../lib/contentQuality.js";

const React = interop(loadReact(), 1);
const PAGE_SIZE = 25;
const PRIORITIES = [
  { key: "foto", label: "Fotografías", description: "Dale una imagen a cada lugar", Icon: CameraIcon },
  { key: "descripcion", label: "Descripciones", description: "Cuenta qué hace especial la visita", Icon: TextIcon },
  { key: "coordenadas", label: "Coordenadas", description: "Ayuda a encontrar cada destino", Icon: LocationIcon },
];

function imageForRow(row, sections, listings) {
  let item = row.origin === "listing" ? listings[row.nodeKey] : sections[row.nodeKey];
  if (row.path !== "Ficha principal") for (const key of row.path.split(" / ")) item = item && typeof item === "object" && Object.hasOwn(item, key) ? item[key] : null;
  for (const field of ["small", "thumbnail", "card", "imagen", "image", "imageUrl", "heroImage", "foto", "photo", "cover", "bg", "url", "url_archivo"]) {
    if (typeof item?.[field] === "string" && item[field].trim()) return item[field];
  }
  return "";
}
function QualityThumbnail({ src, title }) {
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [src]);
  return <div className={`quality-thumbnail${!src || failed ? " is-empty" : ""}`}>
    {src && !failed ? <img src={src} alt={`Fotografía de ${title}`} loading="lazy" decoding="async" onError={() => setFailed(true)} /> : <CameraIcon aria-hidden="true" />}
  </div>;
}

export default function AdminContentQuality() {
  const { sections = {}, listings = {}, loading, contentErrors = {} } = useContent();
  const [module, setModule] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [includeHidden, setIncludeHidden] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const errors = Object.entries(contentErrors).filter(([path]) => Object.hasOwn(QUALITY_MODULES, path.replace(/^content\/(?:listings\/)?/, "")));
  const failedPaths = errors.map(([path]) => path).sort().join("|");
  const report = React.useMemo(() => buildContentQualityReport(sections, listings, { includeHidden, excludedPaths: failedPaths ? failedPaths.split("|") : [] }), [sections, listings, includeHidden, failedPaths]);
  const filtered = React.useMemo(() => filterContentQuality(report.incomplete, { module, reason, query }), [report, module, reason, query]);
  React.useEffect(() => setPage(1), [module, reason, query, includeHidden]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const shown = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = Boolean(module || reason || query);
  const initialLoading = loading && !report.total;
  const completePercent = report.total ? Math.round(report.complete / report.total * 100) : 0;
  const rangeStart = filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, filtered.length);
  const clearFilters = () => { setModule(""); setReason(""); setQuery(""); };

  return <section className="content-quality" aria-label="Revisión del contenido incompleto">
    <div className="quality-intro"><p>Una guía más completa empieza por los detalles.</p><span className={`quality-scope${errors.length ? " is-partial" : ""}`}><span aria-hidden="true" />{errors.length ? "Revisión parcial" : includeHidden ? "Incluye fichas ocultas" : "Catálogo publicado"}</span></div>
    {errors.length > 0 && <div className="quality-error" role="alert"><ReviewIcon aria-hidden="true" /><div><strong>Hay fuentes que no se pudieron revisar.</strong><p>Los resultados muestran únicamente los datos que cargaron correctamente.</p><details><summary>Ver fuentes pendientes</summary><ul>{errors.map(([path, message]) => <li key={path}>{path}: {String(message)}</li>)}</ul></details></div><button type="button" className="quality-button" onClick={() => window.location.reload()}>Reintentar</button></div>}
    <div className="quality-overview" aria-label="Resumen de revisión">
      <div className="quality-progress-panel"><div className="quality-progress-heading"><span><CheckIcon aria-hidden="true" /> Sin pendientes detectados</span><span className="quality-progress-percent">{initialLoading ? "—" : `${completePercent}%`}</span></div><div className="quality-progress-count"><strong>{initialLoading ? "—" : report.complete}</strong><span>/ {initialLoading ? "—" : report.total} fichas</span></div><progress max={report.total || 1} value={report.complete} aria-label="Fichas sin pendientes detectados" /><p>{initialLoading ? "Revisando las publicaciones…" : `${report.total} fichas revisadas${errors.length ? " · Resultado parcial" : ""}`}</p></div>
      <div className="quality-overview-stat"><span className="quality-stat-icon"><ReviewIcon aria-hidden="true" /></span><span>Con pendientes</span><strong>{initialLoading ? "—" : report.incomplete.length}</strong><p>Fichas que necesitan una revisión</p></div>
      <div className="quality-overview-stat"><span className="quality-stat-icon is-neutral"><TextIcon aria-hidden="true" /></span><span>Datos por completar</span><strong>{initialLoading ? "—" : report.issueCount}</strong><p>Una ficha puede tener varios pendientes</p></div>
    </div>
    <div className="quality-priorities" aria-label="Prioridades de revisión">{PRIORITIES.map(({ key, label, description, Icon }) => <button key={key} type="button" className={`quality-priority${reason === key ? " is-active" : ""}`} aria-pressed={reason === key} onClick={() => setReason(reason === key ? "" : key)}><span className="quality-priority-icon"><Icon aria-hidden="true" /></span><span className="quality-priority-copy"><span>{label}<strong>{initialLoading ? "—" : report.byReason[key] || 0}</strong></span><small>{description}</small></span><ArrowRightIcon className="quality-priority-arrow" aria-hidden="true" /></button>)}</div>
    <div className="quality-worklist">
      <div className="quality-list-heading"><div><h2>Fichas por completar <span>{initialLoading ? "—" : report.incomplete.length}</span></h2><p>Abre su sección y completa la información pendiente.</p></div>{!loading && <span className="quality-result-range">{rangeStart}–{rangeEnd} de {filtered.length}</span>}</div>
      <div className="quality-filters">
        <label className="quality-search"><span className="quality-visually-hidden">Buscar ficha</span><SearchIcon aria-hidden="true" /><input type="search" aria-label="Buscar ficha" value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar por nombre o isla…" /></label>
        <label><span className="quality-visually-hidden">Sección</span><PromoSelect aria-label="Sección" value={module} onChange={event => setModule(event.target.value)}><option value="">Todas las secciones</option>{Object.entries(QUALITY_MODULES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</PromoSelect></label>
        <label><span className="quality-visually-hidden">Dato pendiente</span><PromoSelect aria-label="Dato pendiente" value={reason} onChange={event => setReason(event.target.value)}><option value="">Todos los pendientes</option>{Object.entries(QUALITY_REASONS).map(([key, label]) => <option key={key} value={key}>{label} ({report.byReason[key] || 0})</option>)}</PromoSelect></label>
      </div>
      <div className="quality-list-options"><div className="quality-list-options-left"><label className="quality-hidden-toggle"><input type="checkbox" checked={includeHidden} onChange={event => setIncludeHidden(event.target.checked)} />Incluir fichas ocultas</label>{hasFilters && <button type="button" className="quality-clear" onClick={clearFilters}>Limpiar filtros</button>}</div><details className="quality-method"><summary>Criterios de revisión</summary><p>Se comprueba la presencia de datos según el tipo de ficha. No se verifica si los enlaces funcionan. Las traducciones conocidas cuentan como disponibles y los nombres propios no generan avisos de traducción. Los pendientes no impiden publicar.</p></details></div>
      {loading && <p role="status" className="quality-loading"><span aria-hidden="true" />Cargando catálogo para completar la revisión…</p>}
      {!loading && !report.total ? <div className="quality-empty"><span className="quality-empty-icon"><ReviewIcon aria-hidden="true" /></span><h3>{errors.length ? "El catálogo no pudo cargarse" : "Tu catálogo empieza aquí"}</h3><p>{errors.length ? "Reintenta la carga para poder revisar las publicaciones." : "Cuando publiques una ficha, revisaremos aquí sus datos."}</p></div>
        : shown.length === 0 && !loading ? <div className="quality-empty"><span className="quality-empty-icon"><CheckIcon aria-hidden="true" /></span><h3>{hasFilters ? "No hay fichas con estos filtros" : errors.length ? "Sin pendientes en las fuentes cargadas" : "Todo al día en esta revisión"}</h3><p>{hasFilters ? "Prueba con otra sección, otro dato o un nombre distinto." : "No se detectaron datos faltantes en las fichas analizadas."}</p>{hasFilters && <button type="button" className="quality-button" onClick={clearFilters}>Ver todos los pendientes</button>}</div>
          : shown.length > 0 ? <>
            <p className="quality-visually-hidden" role="status">{filtered.length} {filtered.length === 1 ? "ficha con pendientes" : "fichas con pendientes"}{hasFilters ? " para estos filtros" : ""}.</p>
            <div className="quality-table-wrap"><table className="quality-table"><thead><tr><th scope="col">Publicación</th><th scope="col">Sección</th><th scope="col">Por completar</th><th scope="col"><span className="quality-visually-hidden">Acción</span></th></tr></thead><tbody>{shown.map(row => <tr key={row.key}>
              <td className="quality-publication-cell"><div className="quality-publication"><QualityThumbnail src={imageForRow(row, sections, listings)} title={row.title} /><div className="quality-publication-copy"><strong className="quality-title">{row.title}</strong><span className="quality-context">{row.context || (row.origin === "listing" ? "Publicación individual" : "Contenido del catálogo")}{!row.published && <span className="quality-hidden-label">Oculta</span>}</span><details className="quality-reference"><summary>Referencia de la ficha</summary><span>{row.id || row.path}</span></details></div></div></td>
              <td className="quality-module-cell" data-label="Sección"><span className="quality-module">{row.moduleLabel}</span></td>
              <td className="quality-pending-cell" data-label="Por completar"><ul className="quality-issues">{row.issues.map(issue => <li key={issue.code}><span className={`quality-issue is-${issue.code}`} title={issue.detail}>{issue.label}</span></li>)}</ul></td>
              <td className="quality-action"><Link className="quality-review-link" to={row.editHref} aria-label={`Revisar ficha de ${row.title}`}>Revisar ficha<ArrowRightIcon aria-hidden="true" /></Link></td>
            </tr>)}</tbody></table></div>
            <div className="quality-list-footer"><span>Mostrando {rangeStart}–{rangeEnd} de {filtered.length} fichas</span><nav className="quality-pagination" aria-label="Páginas del contenido incompleto"><button type="button" className="quality-button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ArrowLeftIcon aria-hidden="true" /><span>Anterior</span></button><span className="quality-page-number">{currentPage} <span>/ {pageCount}</span></span><button type="button" className="quality-button" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}><span>Siguiente</span><ArrowRightIcon aria-hidden="true" /></button></nav></div>
          </> : null}
    </div>
  </section>;
}
