import React from "../vendor/react.js";
import { doc, onSnapshot } from "../vendor/index.esm-CNPPGjUx.js";
import { db } from "../recovered/firestore.jsx";
import AdminTable from "./AdminTable.jsx";
import { surveyStatisticRows, surveyStatisticsCsv } from "../lib/surveyStatistics.js";
export default function AdminAnonymousStats() {
  const [stats, setStats] = React.useState(null), [loading, setLoading] = React.useState(true), [error, setError] = React.useState(""), [refresh, setRefresh] = React.useState(0);
  React.useEffect(() => onSnapshot(doc(db, "surveyStatistics", "satisfaccion-v1"), snapshot => { setStats(snapshot.exists() ? snapshot.data() : { total: 0 }); setLoading(false); setError(""); }, () => { setLoading(false); setError("No se pudieron cargar las estadísticas anónimas. Verifica la sesión administrativa y vuelve a intentar."); }), [refresh]);
  const labels = { usability: "Facilidad de uso", design: "Diseño", information: "Utilidad de la información", foundInformation: "Información encontrada" };
  const exportCsv = () => { const url = URL.createObjectURL(new Blob(["\uFEFF", surveyStatisticsCsv(stats)], { type: "text/csv;charset=utf-8" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "promoweapp-estadisticas-satisfaccion-v1.csv"; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  return <section className="admin-table-card admin-table-card-spaced"><div className="admin-table-header"><div><h2>Encuesta anónima · Web y app</h2><p>Total de respuestas confirmadas: {stats?.total ?? 0}. Los porcentajes usan el total de cada pregunta.</p></div><button className="btn btn-outline" disabled={loading || !!error || !stats} onClick={exportCsv}>Exportar CSV</button></div>
    {error && <div className="admin-alert admin-alert-error" role="alert">{error}<button className="btn btn-outline" onClick={() => { setLoading(true); setRefresh(value => value + 1); }}>Reintentar</button></div>}
    {loading ? <p className="admin-loading-state" role="status">Cargando estadísticas compartidas…</p> : !error && <AdminTable label="Estadísticas de la encuesta anónima" labels={["Pregunta", "Respuesta", "Total", "Porcentaje"]}><thead><tr><th>Pregunta</th><th>Respuesta</th><th>Total</th><th>Porcentaje</th></tr></thead><tbody>{surveyStatisticRows(stats).map(row => <tr key={`${row.question}-${row.value}`}><td>{labels[row.question]}</td><td>{{ si: "Sí", parcialmente: "Parcialmente", no: "No" }[row.value] || row.value}</td><td>{row.count}</td><td>{row.percentage}%</td></tr>)}</tbody></AdminTable>}
  </section>;
}
