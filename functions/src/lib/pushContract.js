const crypto = require("node:crypto");
const { HttpsError } = require("firebase-functions/v2/https");

function isExpoPushToken(value) { return typeof value === "string" && /^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$/.test(value) && value.length <= 300; }
function tokenDocumentId(value) { return crypto.createHash("sha256").update(value).digest("hex"); }
function normalizeWebSubscription(value) {
  try {
    const url = new URL(value?.endpoint);
    const hosts = ["fcm.googleapis.com", "updates.push.services.mozilla.com", "updates.push.services.mozilla.org", "web.push.apple.com"];
    const approvedHost = hosts.includes(url.hostname) || url.hostname.endsWith(".notify.windows.com");
    if (!approvedHost || url.protocol !== "https:" || url.username || url.password || url.port || url.hash || url.href.length > 2048) throw new Error();
    const keys = value.keys;
    if (!keys || !/^[A-Za-z0-9_-]+={0,2}$/.test(keys.p256dh) || !/^[A-Za-z0-9_-]+={0,2}$/.test(keys.auth)
      || Buffer.from(keys.p256dh, "base64url").length !== 65 || Buffer.from(keys.auth, "base64url").length !== 16) throw new Error();
    return { endpoint: url.href, keys: { p256dh: keys.p256dh, auth: keys.auth } };
  } catch { throw new HttpsError("invalid-argument", "La suscripción Web Push no es válida."); }
}
function sanitizeNotificationData(value) {
  if (value == null) return { path: "/" };
  let encoded;
  try { encoded = JSON.stringify(value); } catch { encoded = null; }
  if (typeof value !== "object" || Array.isArray(value) || !encoded || Buffer.byteLength(encoded) > 4096) {
    throw new HttpsError("invalid-argument", "Los datos de la notificación no son válidos.");
  }
  const path = value.path || value.url || "/";
  if ((value.url && (typeof value.url !== "string" || !value.url.startsWith("/") || value.url.startsWith("//") || value.url.includes("\\")))
    || typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")
    || /[\u0000-\u001f]/.test(path) || path.length > 512) {
    throw new HttpsError("invalid-argument", "El destino debe ser una ruta de Promowebapp.");
  }
  return { ...JSON.parse(JSON.stringify(value)), path };
}
function managementToken(identifier, installationId, secret) {
  if (!secret) throw new HttpsError("unavailable", "El registro de avisos no está configurado.");
  return crypto.createHmac("sha256", secret).update(`push-manage:${identifier}:${installationId}`).digest("base64url");
}
function matchesSegment(role, segment) {
  return segment === "todos" || (segment === "editores" ? ["editor", "administrador"].includes(role) : role === "visualizador");
}
module.exports = { isExpoPushToken, tokenDocumentId, normalizeWebSubscription, sanitizeNotificationData, managementToken, matchesSegment };
