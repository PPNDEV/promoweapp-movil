import app from "./firebase";

/**
 * Firebase Analytics arrastra ~150 KB de gtag desde googletagmanager.com. El
 * banner de privacidad pide permiso explícito para las métricas, así que solo se
 * carga cuando la respuesta guardada es "accepted": antes se descargaba en toda
 * visita aunque el usuario hubiese elegido "Solo necesarias".
 */
export const CONSENT_KEY = "visit-santa-rosa-analytics-consent";

let loading = null;

export function hasAnalyticsConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY) === "accepted";
  } catch {
    // Modo privado o almacenamiento bloqueado: se trata como no consentido.
    return false;
  }
}

export function loadAnalytics() {
  if (loading) return loading;
  if (import.meta.env.VITE_USE_FIREBASE_EMULATORS === "true") return null;

  loading = import("firebase/analytics")
    .then(async ({ getAnalytics, isSupported }) =>
      (await isSupported()) ? getAnalytics(app) : null,
    )
    .catch(() => null);
  return loading;
}

/** Carga las métricas si hay consentimiento, esperando a que el navegador esté ocioso. */
export function loadAnalyticsIfConsented() {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) return;
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(() => loadAnalytics(), { timeout: 5000 });
  } else {
    window.setTimeout(() => loadAnalytics(), 3000);
  }
}
