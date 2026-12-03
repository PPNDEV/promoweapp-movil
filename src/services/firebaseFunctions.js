import { connectFunctionsEmulator, getFunctions } from "firebase/functions";
import app from "./firebase";

export const functions = getFunctions(app, "us-central1");

if (
  import.meta.env.DEV &&
  import.meta.env.VITE_USE_FIREBASE_EMULATORS === "true"
) {
  try {
    connectFunctionsEmulator(functions, "127.0.0.1", 5001);
  } catch {
    // Ignorar si ya se conectó.
  }
}
