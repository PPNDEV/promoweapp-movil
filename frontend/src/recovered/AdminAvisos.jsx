import React from "../vendor/react.js";
import PromoSelect from "../components/PromoSelect.jsx";
import { callBackend } from "./App.jsx";
import AdminCampaignHistory from "../components/AdminCampaignHistory.jsx";
import "../styles/editor-submissions.css";
export default function AdminAvisos({ currentUser }) {
  const [form, setForm] = React.useState({ title: "", body: "", path: "/eventos", segment: "todos" });
  const [busy, setBusy] = React.useState(false), [error, setError] = React.useState(""), [receipt, setReceipt] = React.useState(null);
  const attempt = React.useRef(null), inFlight = React.useRef(false);
  const update = (key, value) => setForm(previous => ({ ...previous, [key]: value }));
  const send = async event => {
    event.preventDefault(); if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError("");
    try {
      if (!attempt.current) attempt.current = { title: form.title.trim(), body: form.body.trim(), data: { path: form.path }, segment: form.segment, campaignId: `web-${crypto.randomUUID()}` };
      const result = await callBackend("adminSendPushNotification", attempt.current);
      if (!result.data?.success || !result.data.campaignId) throw Error("El servidor no confirmó la campaña. Reintenta con el mismo identificador.");
      setReceipt(result.data);
    } catch (failure) { if (["functions/invalid-argument", "functions/permission-denied"].includes(failure?.code)) attempt.current = null; setError(failure.message || "No se pudo confirmar la campaña. Reintenta para consultar el mismo envío."); }
    finally { inFlight.current = false; setBusy(false); }
  };
  if (currentUser?.role !== "administrador" || currentUser?.active === false) return <p className="admin-readonly-note">Los avisos solo pueden enviarse desde una cuenta administrativa activa.</p>;
  return <div><section className="admin-table-card editor-compose" style={{ maxWidth: 760 }}><div className="admin-table-header"><div><h2>Enviar un aviso</h2><p>Una campaña para los navegadores y dispositivos suscritos al mismo proyecto.</p></div></div><form className="editor-compose-form" onSubmit={send}>
    {error && <p className="admin-alert admin-alert-error" role="alert">{error}</p>}
    {receipt ? <div role="status"><h3>Campaña registrada</h3><p>Identificador: {receipt.campaignId}</p><p>Aceptadas por el proveedor: {receipt.accepted ?? 0}. Errores: {receipt.failed ?? receipt.rejected ?? 0}.</p><p>La aceptación del proveedor no acredita la recepción en un navegador o dispositivo. La entrega se verifica por separado.</p><button className="btn btn-outline" type="button" onClick={() => { attempt.current = null; setReceipt(null); setForm({ title: "", body: "", path: "/eventos", segment: "todos" }); }}>Preparar otro aviso</button></div> : <>
      <fieldset disabled={busy || !!attempt.current}><legend className="sr-only">Contenido del aviso</legend><label className="modal-field">Título<input required maxLength={100} value={form.title} onChange={event => update("title", event.target.value)} /></label><label className="modal-field">Mensaje<textarea required maxLength={500} rows={4} value={form.body} onChange={event => update("body", event.target.value)} /></label><label className="modal-field">Destinatarios<PromoSelect value={form.segment} onChange={event => update("segment", event.target.value)}><option value="todos">Todos</option><option value="turistas">Turistas</option><option value="editores">Editores</option></PromoSelect></label><label className="modal-field">Abrir al tocar el aviso<PromoSelect value={form.path} onChange={event => update("path", event.target.value)}><option value="/eventos">Eventos</option><option value="/actividades">Actividades</option><option value="/gastronomia">Gastronomía</option><option value="/hospedaje">Hospedaje</option><option value="/transporte">Transporte</option><option value="/flora-fauna">Flora y fauna</option><option value="/encuesta">Encuesta</option></PromoSelect></label></fieldset>
      <p className="editor-form-help">Solo se incluyen suscripciones con consentimiento y activas en el segmento elegido. Evita información privada en el mensaje.</p><button className="btn btn-primary" disabled={busy} type="submit">{busy ? "Confirmando campaña…" : attempt.current ? "Reintentar campaña" : "Enviar aviso"}</button>
    </>}
  </form></section><AdminCampaignHistory /></div>;
}
