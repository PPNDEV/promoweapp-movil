import app from "./firebase";

/**
 * De dónde sale el contenido del CMS, y por qué de dos formas distintas.
 *
 * **Sitio público → REST, una sola lectura.** Un turista no está mirando la
 * pantalla cuando un editor publica: no necesita tiempo real. A cambio, evitar
 * el WebSocket quita de la portada el SDK de Realtime Database (142 KB) y, sobre
 * todo, evita el fallback a long-polling que dispara Firebase cuando el
 * WebSocket no conecta. Ese fallback traía tres problemas medidos en
 * PageSpeed: listeners `unload` obsoletos (servidos por Google, no por
 * nosotros), errores en consola y 81 KB de peticiones `/.lp` sin caché.
 *
 * **Panel → WebSocket, en vivo.** Un editor sí tiene que ver su propio cambio
 * al instante, así que `/admin` carga el SDK a demanda y se suscribe con
 * `onValue`. Al ser una ruta perezosa, ese chunk nunca entra en el bundle
 * público.
 *
 * Las respuestas REST llegan con `Cache-Control: no-cache`, o sea que el
 * navegador las revalida siempre: no hay riesgo de servir contenido viejo.
 */
const DATABASE_URL = String(
  import.meta.env.VITE_FIREBASE_DATABASE_URL || "",
).replace(/\/$/, "");

const USE_EMULATORS =
  import.meta.env.DEV && import.meta.env.VITE_USE_FIREBASE_EMULATORS === "true";

/**
 * Con emuladores el endpoint REST vive en otro host y necesita `?ns=`. En vez
 * de duplicar esa configuración, en desarrollo se usa siempre el SDK, que ya
 * está apuntado al emulador.
 */
export const canReadOverRest = Boolean(DATABASE_URL) && !USE_EMULATORS;

export async function readNodeOverRest(path, signal) {
  const response = await fetch(`${DATABASE_URL}/${path}.json`, { signal });
  if (!response.ok) throw new Error(`RTDB REST ${response.status}`);
  return response.json();
}

let livePromise = null;

/**
 * Carga el SDK de Realtime Database a demanda. Solo lo llaman el panel y el
 * modo desarrollo con emuladores: si alguna pantalla pública acaba usándolo,
 * `firebase-database` volverá al grafo de precarga de la portada. Ver la
 * comprobación en PERFORMANCE_GUIDE.md, regla 6.
 */
export function loadLiveDatabase() {
  if (livePromise) return livePromise;

  livePromise = import("firebase/database").then((firebaseDatabase) => {
    const rtdb = firebaseDatabase.getDatabase(app);
    if (USE_EMULATORS) {
      try {
        firebaseDatabase.connectDatabaseEmulator(rtdb, "127.0.0.1", 9000);
      } catch {
        // Ignorar si ya se conectó.
      }
    }
    return { ...firebaseDatabase, rtdb };
  });

  return livePromise;
}
