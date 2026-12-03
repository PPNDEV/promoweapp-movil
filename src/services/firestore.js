import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import app from "./firebase";

/**
 * Firestore vive en su propio módulo (igual que storage y functions) porque solo
 * lo usan el panel de administración, /resenas y el perfil de un usuario
 * autenticado. Cuando `getFirestore` se creaba dentro de services/firebase.js
 * —que sí está en la ruta crítica por `rtdb`— el bundle de Firestore (104 KB
 * comprimido) se precargaba en la portada pública sin llegar a usarse.
 */
export const db = getFirestore(app);

if (
  import.meta.env.DEV &&
  import.meta.env.VITE_USE_FIREBASE_EMULATORS === "true"
) {
  try {
    connectFirestoreEmulator(db, "127.0.0.1", 8085);
  } catch {
    // Ignorar si ya se conectó.
  }
}
