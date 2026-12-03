import "./PublicationTools.css";
import React from "../vendor/react.js";
import { m as ClockIcon, ot as RefreshIcon, ct as CloseIcon } from "../vendor/ui-vendor-C4Gx9-_f.js";

export default function PublicationConflict({ onReload, busy = false }) {
  const [confirming, setConfirming] = React.useState(false), [reloading, setReloading] = React.useState(false), [error, setError] = React.useState("");
  const cancelButton = React.useRef(null), startButton = React.useRef(null);
  React.useEffect(() => { if (confirming) cancelButton.current?.focus(); }, [confirming]);
  const cancel = () => { setConfirming(false); requestAnimationFrame(() => startButton.current?.focus()); };
  const reload = async () => {
    if (busy || reloading) return;
    setReloading(true); setError("");
    try { await onReload(); setConfirming(false); }
    catch { setError("No se pudo cargar la versión publicada. Tu borrador se conserva."); }
    finally { setReloading(false); }
  };
  return <aside className={`publication-conflict${confirming ? " publication-conflict--confirming" : ""}`} role="alert" onKeyDown={event => { if (event.key === "Escape" && confirming && !busy && !reloading) { event.preventDefault(); cancel(); } }}>
    <span className="publication-conflict-icon"><ClockIcon aria-hidden="true" /></span>
    <div className="publication-conflict-body"><span className="publication-eyebrow">Cambios simultáneos</span><h3>Hay una versión más reciente</h3><p>Tu borrador está a salvo. Otra persona actualizó este contenido después de que lo abrieras.</p>
      {error && <p className="publication-conflict-error">{error}</p>}
      {confirming ? <div className="publication-conflict-confirm"><h4>¿Cargar la versión publicada?</h4><p>Se descartarán tus cambios y archivos sin guardar. El contenido público seguirá igual.</p><div className="publication-tools-actions"><button ref={cancelButton} type="button" className="publication-button publication-button--secondary" disabled={busy || reloading} onClick={cancel}>Conservar mi borrador</button><button type="button" className="publication-button publication-button--primary" disabled={busy || reloading} onClick={reload}><RefreshIcon className={reloading ? "publication-spin" : ""} aria-hidden="true" />{reloading ? "Cargando…" : "Descartar y cargar versión publicada"}</button></div></div>
        : <button ref={startButton} type="button" className="publication-button publication-button--secondary" disabled={busy || reloading} onClick={() => setConfirming(true)}><RefreshIcon aria-hidden="true" />Cargar versión publicada</button>}
    </div>
    {confirming && <button type="button" className="publication-icon-button publication-conflict-close" disabled={busy || reloading} aria-label="Conservar mi borrador y cerrar confirmación" onClick={cancel}><CloseIcon aria-hidden="true" /></button>}
  </aside>;
}
