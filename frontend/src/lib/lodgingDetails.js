export function googleMapsUrl(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 2048 || /[\u0000-\u001f\u007f]/.test(value)) return "";
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return "";
    const host = url.hostname.toLowerCase();
    const allowed = host === "maps.google.com"
      || (host === "maps.app.goo.gl" && url.pathname.length > 1)
      || (host === "goo.gl" && /^\/maps(?:\/|$)/.test(url.pathname))
      || (["google.com", "www.google.com", "google.com.ec", "www.google.com.ec"].includes(host) && /^\/maps(?:\/|$)/.test(url.pathname));
    return allowed ? url.href : "";
  } catch { return ""; }
}

export function validLodgingPrice(value) {
  if (value === "" || value == null) return true;
  if (typeof value !== "number" && (typeof value !== "string" || !/^\d+(?:\.\d{1,2})?$/.test(value.trim()))) return false;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 && amount <= Number.MAX_SAFE_INTEGER / 100
    && Math.abs(amount * 100 - Math.round(amount * 100)) < 0.000001;
}

export function lodgingDraftError(value, previous, path = []) {
  if (!value || typeof value !== "object") return null;
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      const item = value[index];
      const before = item?.id != null && Array.isArray(previous)
        ? previous.find(entry => entry?.id === item.id) : previous?.[index];
      const error = lodgingDraftError(item, before, [...path, index]);
      if (error) return error;
    }
    return null;
  }
  for (const [field, entry] of Object.entries(value)) {
    if (entry !== previous?.[field]) {
      if (field === "precio" && !validLodgingPrice(entry)) return { path: [...path, field], message: "Escribe un precio no negativo en USD, con hasta dos decimales, o deja el campo vacío." };
      if (field === "mapsUrl" && entry && !googleMapsUrl(entry)) return { path: [...path, field], message: "Usa un enlace HTTPS de Google Maps, por ejemplo maps.app.goo.gl o google.com/maps, o deja el campo vacío." };
    }
    const error = lodgingDraftError(entry, previous?.[field], [...path, field]);
    if (error) return error;
  }
  return null;
}

export function formatLodgingPrice(value, language = "es") {
  if (value === "" || value == null) return "";
  if (!validLodgingPrice(value)) return typeof value === "string" ? value.trim() : "";
  return new Intl.NumberFormat({ es: "es-EC", en: "en-US", pt: "pt-BR" }[language] || "es-EC", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(Number(value));
}
