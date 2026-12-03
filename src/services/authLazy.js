import app from "./firebase";

/**
 * Ver PERFORMANCE_GUIDE.md, regla 2.
 *
 * Firebase Auth no pertenece a la ruta crítica de la portada pública: nadie
 * inicia sesión desde ella. Cuando `services/firebase.js` llamaba a `getAuth()`
 * en el ámbito del módulo, cada visita anónima pagaba tres cosas:
 *
 *   1. el chunk `firebase-auth` (118 KB) precargado desde el HTML,
 *   2. `promoweapp.firebaseapp.com/__/auth/iframe.js` (95 KB), y
 *   3. la llamada encadenada a `identitytoolkit/getProjectConfig`.
 *
 * Esa cadena era la ruta crítica más larga de la página (2,9 s). Aquí el SDK se
 * importa a demanda y `initializeAuth` se configura *sin* popupRedirectResolver:
 * la app solo usa signInWithEmailAndPassword, así que el iframe de gapi —el
 * único motivo por el que existe ese resolver— nunca hace falta.
 */
let authPromise = null;

export function loadAuth() {
  if (authPromise) return authPromise;

  authPromise = import("firebase/auth").then((firebaseAuth) => {
    const auth = firebaseAuth.initializeAuth(app, {
      persistence: [
        firebaseAuth.indexedDBLocalPersistence,
        firebaseAuth.browserLocalPersistence,
      ],
    });

    if (
      import.meta.env.DEV &&
      import.meta.env.VITE_USE_FIREBASE_EMULATORS === "true"
    ) {
      try {
        firebaseAuth.connectAuthEmulator(auth, "http://127.0.0.1:9099", {
          disableWarnings: true,
        });
      } catch {
        // Ignorar si ya se conectó.
      }
    }

    return { ...firebaseAuth, auth };
  });

  return authPromise;
}

/**
 * Pista local de sesión. Permite saber, sin cargar el SDK, si esta persona
 * llegó con la sesión iniciada: en ese caso Auth se carga de inmediato y la
 * cabecera no parpadea entre "Administrador" y "Salir". Para una visita anónima
 * —el caso que mide PageSpeed— la pista no existe y el SDK espera a estar
 * ocioso.
 */
const SESSION_HINT_KEY = "visit-santa-rosa-session-hint";

export function readSessionHint() {
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeSessionHint(hasSession) {
  try {
    if (hasSession) {
      window.localStorage.setItem(SESSION_HINT_KEY, "1");
    } else {
      window.localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // Modo privado o almacenamiento lleno: la pista es solo una optimización.
  }
}
