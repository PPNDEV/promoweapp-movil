// Recuperado de firestore-B60-0jzg.js; ver RECOVERY.md.
import { firebaseApp } from "./App.jsx";
import { configureFirestoreEmulator } from "../config/firebase.js";
import { en as t } from "../vendor/firebase-firestore-OkXnRsx0.js";
import * as firestoreSdk from "../vendor/index.esm-CNPPGjUx.js";
var n = t(firebaseApp);
configureFirestoreEmulator(firestoreSdk, n);
export { n as db };
