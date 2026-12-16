const favoritesKey = "promoweapp-favorites-v1";
export const surveySectionId = "encuesta-satisfaccion";
const invitationKey = `promoweapp-invitation-${surveySectionId}-v1`;
const answeredKey = `promoweapp-answered-${surveySectionId}-v1`;

export function shouldInviteToSurvey(browser = globalThis) {
  try {
    return !browser.localStorage.getItem(answeredKey) && !browser.sessionStorage.getItem(invitationKey);
  } catch {
    return false;
  }
}

export function dismissSurveyInvitation(browser = globalThis) {
  try { browser.sessionStorage.setItem(invitationKey, "1"); } catch {}
}

export function rememberSurveyResponse(browser = globalThis) {
  // A storage failure must not turn a confirmed submission into an error.
  try { browser.localStorage.setItem(answeredKey, "1"); } catch { dismissSurveyInvitation(browser); }
}

export function favoriteKey(moduleKey, item) { return `${moduleKey}:${item.origin || "editorial"}:${item.id}`; }
export function readFavorites(storage = globalThis.localStorage) {
  try { const value = JSON.parse(storage.getItem(favoritesKey) || "[]"); return Array.isArray(value) ? [...new Set(value.filter(item => typeof item === "string" && item.length < 240))].slice(0, 500) : []; } catch { return []; }
}
export function toggleFavorite(key, storage = globalThis.localStorage) {
  const current = readFavorites(storage), next = current.includes(key) ? current.filter(item => item !== key) : [...current, key].slice(-500);
  storage.setItem(favoritesKey, JSON.stringify(next));
  return next;
}
export function visitorInstallationId(storage = globalThis.localStorage, crypto = globalThis.crypto) {
  const key = "promoweapp-installation-v1", previous = storage.getItem(key);
  if (/^[A-Za-z0-9_-]{16,128}$/.test(previous || "")) return previous;
  const bytes = new Uint8Array(24); crypto.getRandomValues(bytes);
  const value = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  storage.setItem(key, value); return value;
}
export function webPushPublicKey(value) {
  const raw = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, char => char.charCodeAt(0));
}
