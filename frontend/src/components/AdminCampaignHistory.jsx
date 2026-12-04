import React from "../vendor/react.js";
import { collection, query, orderBy, limit, onSnapshot } from "../vendor/index.esm-CNPPGjUx.js";
import { db } from "../recovered/firestore.jsx";
import AdminTable from "./AdminTable.jsx";
const statusLabels = { sending: "Procesando", completed: "Procesada", partial: "Procesada con errores", simulated: "Simulada en pruebas", failed: "Falló el procesamiento" };
const count = value => Number.isFinite(Number(value)) && value !== null && value !== undefined ? Number(value) : "Sin dato";
function campaignDate(value) {
  const date = value?.toDate?.() || (value ? new Date(value) : null);
  return date && !Number.isNaN(date.valueOf()) ? new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(date) : "Fecha sin registrar";
}
export default function AdminCampaignHistory() {
  const [items, setItems] = React.useState([]), [loading, setLoading] = React.useState(true), [error, setError] = React.useState(""), [refresh, setRefresh] = React.useState(0);
  React.useEffect(() => {
    setLoading(true); setError("");
    return onSnapshot(query(collection(db, "pushCampaigns"), orderBy("createdAt", "desc"), limit(20)), snapshot => {
      setItems(snapshot.docs.map(document => ({ ...document.data(), id: document.id }))); setLoading(false);
    }, () => { setItems([]); setLoading(false); setError("No se pudo consultar el historial de campañas. Comprueba tu sesión administrativa y pulsa Reintentar."); });
  }, [refresh]);
  return <section className="admin-table-card admin-table-card-spaced" aria-labelledby="campaign-history-heading">
    <div className="admin-table-header"><div><h2 id="campaign-history-heading">Historial de campañas</h2><p>Las 20 campañas más recientes. Aceptadas indica la respuesta del proveedor y no confirma la recepción en un dispositivo.</p></div><button type="button" className="btn btn-outline" disabled={loading} onClick={() => setRefresh(value => value + 1)}>Reintentar</button></div>
    {loading ? <p className="admin-loading-state" role="status">Cargando campañas…</p> : error ? <p className="admin-alert admin-alert-error" role="alert">{error}</p> : !items.length ? <div className="admin-empty-state"><h3>Todavía no hay campañas</h3><p>Los avisos registrados aparecerán aquí con el resultado de su procesamiento.</p></div> : <AdminTable label="Historial de campañas de avisos" labels={["Campaña", "Destinatarios", "Fecha", "Estado", "Aceptadas", "Rechazadas", "Simuladas"]}><thead><tr><th>Campaña</th><th>Destinatarios</th><th>Fecha</th><th>Estado</th><th>Aceptadas</th><th>Rechazadas</th><th>Simuladas</th></tr></thead><tbody>{items.map(item => <tr key={item.id}><td><strong>{item.title || "Campaña sin título"}</strong><small style={{ display: "block", overflowWrap: "anywhere" }}>{item.id}</small></td><td>{{ turistas: "Turistas", editores: "Editores", todos: "Todos" }[item.segment] || "Sin segmento registrado"}</td><td>{campaignDate(item.createdAt)}</td><td>{statusLabels[item.status] || "Estado sin registrar"}{item.status === "sending" && <small style={{ display: "block" }}>El resultado todavía no es definitivo.</small>}{item.status === "failed" && <small style={{ display: "block" }}>Requiere revisión antes de intentar otro envío.</small>}</td><td>{count(item.accepted)}</td><td>{count(item.rejected)}</td><td>{count(item.simulated)}</td></tr>)}</tbody></AdminTable>}
  </section>;
}
