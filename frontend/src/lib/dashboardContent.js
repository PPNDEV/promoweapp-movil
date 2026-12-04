export function publishedCatalogSummary(content = []) {
  const entries = new Map();
  for (const [index, item] of content.entries()) {
    if (!item || item.active === false || item.activo === false) continue;
    const type = item.contentType || "otro";
    const key = `${type}:${item.id || item.uid || `row-${index}`}`;
    if (!entries.has(key)) entries.set(key, item);
  }
  const byType = {};
  for (const item of entries.values()) {
    const type = item.contentType || "otro";
    byType[type] = (byType[type] || 0) + 1;
  }
  return { total: entries.size, byType };
}

export function validEventDate(event = {}) {
  for (const value of [event.fecha, event.date]) {
    if (value == null || value === "") continue;
    const source = typeof value.toDate === "function" ? value.toDate()
      : typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? `${value}T12:00:00` : value;
    const date = source instanceof Date ? source : new Date(source);
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split("-").map(Number);
      if (date.getFullYear() !== year || date.getMonth() + 1 !== month || date.getDate() !== day) continue;
    }
    if (Number.isFinite(date.getTime())) return date;
  }
  return null;
}

export function eventDateLabel(event) {
  return validEventDate(event)?.toLocaleDateString("es-EC", { timeZone: "America/Guayaquil" }) || "Sin fecha programada";
}

export function eventTitle(event = {}) {
  return event.nombre || event.titulo || event.title || event.categoria || event.category || "Sin título";
}
