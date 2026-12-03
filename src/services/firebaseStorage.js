import { connectStorageEmulator, getStorage } from "firebase/storage";
import app from "./firebase";

export const storage = getStorage(app);

if (
  import.meta.env.DEV &&
  import.meta.env.VITE_USE_FIREBASE_EMULATORS === "true"
) {
  try {
    connectStorageEmulator(storage, "127.0.0.1", 9199);
  } catch {
    // Ignorar si ya se conectó.
  }
}
