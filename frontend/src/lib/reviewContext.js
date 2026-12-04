import { normalizeReviewField } from "./reviewContract.js";
const modules = { gastronomia: "gastronomia", hospedajes: "hospedajes", hospedaje: "hospedajes", actividades: "actividades", eventos: "eventos", cooperativas: "cooperativas", transporte: "cooperativas", floraFauna: "floraFauna", "flora-fauna": "floraFauna" };
const active = item => item && item.active !== false && item.activo !== false && item.raw?.active !== false && item.raw?.activo !== false;
export function parseReviewContext(search) {
  const params = new URLSearchParams(search);
  const requested = params.has("contentId") || params.has("contentType");
  if (!requested) return { requested: false };
  const id = params.get("contentId"), moduleKey = modules[params.get("contentType")];
  if (params.getAll("contentId").length !== 1 || params.getAll("contentType").length !== 1 || !moduleKey
    || !id || id.length > 140 || /[.#$\[\]/\u0000-\u001f]/.test(id)) return { requested: true, valid: false, reason: "invalid-context" };
  return { requested: true, valid: true, id, moduleKey };
}
export function reviewTargets(content = {}) {
  const published = [...new Set(Object.values(modules))].flatMap(moduleKey => (Array.isArray(content[moduleKey]) ? content[moduleKey] : []).filter(active).map(item => ({
    id: String(item.id || ""), nombre: normalizeReviewField(item.title || item.nombre || item.titulo || item.cooperativa, 120),
    isla: normalizeReviewField(item.island || item.isla, 80), moduleKey,
    tipoObjetivo: ["gastronomia", "hospedajes"].includes(moduleKey) ? "establecimiento" : "atractivo",
  })).filter(item => item.id && item.nombre));
  const islands = [...new Set(published.map(item => item.isla).filter(Boolean))].map(isla => ({ id: `isla-${isla.toLowerCase().replace(/\s+/g, "-")}`, nombre: isla, isla, tipoObjetivo: "isla", moduleKey: "isla" }));
  return [...islands, ...published];
}
export function resolveReviewContext(search, content) {
  const context = parseReviewContext(search);
  if (!context.requested || !context.valid) return context;
  const target = reviewTargets(content).find(item => item.moduleKey === context.moduleKey && item.id === context.id);
  return target ? { ...context, target } : { ...context, valid: false, reason: "unavailable-content" };
}
export const reviewTargetKey = target => target ? `${target.moduleKey || target.tipoObjetivo}:${target.id}` : "";
