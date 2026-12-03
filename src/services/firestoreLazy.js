/**
 * Carga Firestore (SDK + instancia) a demanda.
 *
 * AuthContext envuelve toda la aplicación, así que está en la ruta crítica de la
 * portada pública; pero solo toca Firestore cuando hay un usuario autenticado.
 * Importarlo de forma estática metía 104 KB comprimidos en la primera carga de
 * cada visitante anónimo.
 */
let cached = null;

export function loadFirestore() {
  if (!cached) {
    cached = Promise.all([import("firebase/firestore"), import("./firestore")]).then(
      ([sdk, { db }]) => ({ db, ...sdk }),
    );
  }
  return cached;
}
