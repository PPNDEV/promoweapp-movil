export const EDITOR_MODULES = [
  ["gastronomia", "Gastronomía"], ["hospedajes", "Hospedaje"],
  ["cooperativas", "Transporte"], ["eventos", "Eventos"],
  ["actividades", "Actividades"], ["floraFauna", "Flora y fauna"],
];
export const submissionState = entry => entry.estado || entry.status || "pendiente";
export const submissionTitle = entry => entry.data?.nombre || entry.data?.titulo || entry.data?.cooperativa || entry.itemData?.nombre || "Publicación sin título";
export const submissionReason = entry => entry.rejectionReason || entry.motivoRechazo || entry.reason || entry.motivo || "";
export function submissionReceipt(result, submissionId) {
  const value = result?.receipt || result;
  if (!value || value.durable !== true || value.receiptVersion !== 1 || value.submissionId !== submissionId || !value.pendingId || !(value.targetId || value.id)
    || !["pendiente", "aprobado", "rechazado"].includes(value.estado || value.status)) {
    throw new Error("El servidor no confirmó el recibo de revisión. Tu formulario y el identificador del envío se conservan. Reintenta para comprobarlo sin duplicar la publicación.");
  }
  return value;
}
export function submissionRows(value) {
  if (Array.isArray(value)) return value;
  return Object.entries(value || {}).map(([id, entry]) => ({ ...entry, id, pendingId: entry.pendingId || id }));
}
export function filterSubmissions(items, status, search) {
  const term = search.trim().toLocaleLowerCase("es");
  return items.filter(entry => (status === "todos" || submissionState(entry) === status)
    && (!term || [submissionTitle(entry), entry.nodeKey, entry.pendingId, entry.submissionId].some(value => String(value || "").toLocaleLowerCase("es").includes(term))))
    .sort((a, b) => Number(b.createdAt || b.submittedAt || 0) - Number(a.createdAt || a.submittedAt || 0));
}
export function listingFormData(form, nodeKey, previous = {}) {
  const data = { ...previous, nombre: form.nombre.trim(), descripcion: form.descripcion.trim(), isla: form.isla.trim(), ubicacion: form.ubicacion.trim(), contacto: form.contacto.trim(), imagen: form.imagen.trim(), active: true };
  for (const key of ["id", "ownerUid", "createdAt", "updatedAt", "approvedAt", "approvedBy", "submissionId", "estado", "status"]) delete data[key];
  if (nodeKey === "cooperativas") data.cooperativa = form.nombre.trim();
  if (nodeKey === "gastronomia") data.ingredientes = String(form.ingredientes ?? previous.ingredientes ?? "").trim();
  if (nodeKey === "floraFauna") data.nombreCientifico = String(form.nombreCientifico ?? previous.nombreCientifico ?? "").trim();
  if (form.lat !== "" || form.lng !== "") {
    const lat = Number(form.lat), lng = Number(form.lng);
    if (form.lat === "" || form.lng === "" || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new Error("Completa una latitud entre −90 y 90 y una longitud entre −180 y 180.");
    data.lat = lat; data.lng = lng;
  } else { delete data.lat; delete data.lng; }
  if (data.imagen && !/^https:\/\//i.test(data.imagen) && !/^http:\/\/(127\.0\.0\.1|localhost):/.test(data.imagen)) throw new Error("La imagen debe usar una dirección HTTPS válida.");
  if (nodeKey === "hospedajes" && form.precio !== "") {
    if (!/^\d+(\.\d{1,2})?$/.test(form.precio) || Number(form.precio) < 0) throw new Error("Escribe un precio en USD mayor o igual a cero, con hasta dos decimales.");
    data.precio = Number(form.precio);
  }
  if (!data.nombre || !data.descripcion) throw new Error("Completa el nombre y la descripción antes de enviar.");
  // Keep existing localization coherent when changing the Spanish source.
  if (data.translations?.es) data.translations = { ...data.translations, es: { ...data.translations.es, nombre: data.nombre, descripcion: data.descripcion, ...(nodeKey === "gastronomia" ? { ingredientes: data.ingredientes } : {}), ...(nodeKey === "floraFauna" ? { nombreCientifico: data.nombreCientifico } : {}) } };
  return data;
}
