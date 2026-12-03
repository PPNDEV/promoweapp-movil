import { callBackend } from "../recovered/App.jsx";
import { publicationValueAt, publicationSectionData, publicationItemPath, syncSpanishEditorialEdits } from "./publicationState.js";
import { submissionReceipt } from "./editorSubmissions.js";

export async function readPublicationDraft(target, path = [], previousItem) {
  const state = (await callBackend("adminGetContentState", target)).data;
  if (target.kind === "section" && previousItem) {
    path = publicationItemPath(state.data, path, previousItem);
    if (!path) throw new Error("La estructura de esta sección cambió. Cierra el formulario y vuelve a abrir la publicación desde la lista actualizada para identificarla con seguridad.");
  }
  return { target, path, data: state.data, revision: state.revision, item: publicationValueAt(state.data, path) };
}

export async function writePublicationDraft(base, itemData, remove = false) {
  if (!base || base.revision === undefined) throw new Error("Carga la versión actual antes de guardar.");
  const { target, path, data, revision } = base;
  const editedData = remove ? itemData : syncSpanishEditorialEdits(itemData, base.item);
  if (target.kind === "section") {
    return callBackend("adminUpsertSection", { nodeKey: target.nodeKey, data: publicationSectionData(data, path, editedData, remove), expectedRevision: revision });
  }
  if (remove) return callBackend("adminDeleteContent", { ...target, expectedRevision: revision });
  const payload = { ...editedData };
  delete payload.id;
  const submissionId = target.kind === "listing" ? (base.submissionId ||= `web-${crypto.randomUUID()}`) : undefined;
  const result = await callBackend("adminUpsertContent", { ...target, itemData: payload, expectedRevision: revision, ...(submissionId ? { submissionId } : {}) });
  if (result.data?.pending === true) submissionReceipt(result.data, submissionId);
  return result;
}
