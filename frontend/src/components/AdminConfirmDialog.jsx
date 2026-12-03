import React from "../vendor/react.js";
import { lt as TrashIcon, ct as CloseIcon } from "../vendor/ui-vendor-C4Gx9-_f.js";

export default function AdminConfirmDialog({ open, title, children, onCancel, onConfirm, confirmLabel = "Eliminar del borrador" }) {
  const dialogRef = React.useRef(null);
  const cancelRef = React.useRef(onCancel);
  const titleId = React.useId();
  const descriptionId = React.useId();
  cancelRef.current = onCancel;
  React.useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement;
    const fallbackFocus = previousFocus?.closest?.(".admin-section-group")?.querySelector(".admin-section-group-header button");
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector('[data-confirm-cancel]')?.focus();
    const handleKey = event => {
      if (event.key === "Escape") {
        event.preventDefault(); event.stopImmediatePropagation(); cancelRef.current();
      } else if (event.key === "Tab") {
        const controls = Array.from(dialogRef.current?.querySelectorAll("button:not([disabled]), a[href], input:not([disabled])") || []).filter(element => element.getClientRects().length);
        if (!controls.length) { event.preventDefault(); return; }
        if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0].focus(); }
      }
    };
    document.addEventListener("keydown", handleKey, true);
    return () => {
      document.removeEventListener("keydown", handleKey, true);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus?.();
      else if (fallbackFocus?.isConnected) fallbackFocus.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return <div className="modal-overlay" onClick={event => { if (event.target === event.currentTarget) onCancel(); }}>
    <div ref={dialogRef} className="modal-box admin-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}>
      <button type="button" className="modal-close-btn" onClick={onCancel} aria-label="Cerrar confirmación"><CloseIcon aria-hidden="true" /></button>
      <div className="admin-confirm-icon"><TrashIcon aria-hidden="true" /></div>
      <h2 id={titleId}>{title}</h2>
      <p id={descriptionId}>{children}</p>
      <div className="modal-actions">
        <button type="button" className="btn btn-outline" data-confirm-cancel onClick={onCancel}>Cancelar</button>
        <button type="button" className="btn btn-danger" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </div>
  </div>;
}
