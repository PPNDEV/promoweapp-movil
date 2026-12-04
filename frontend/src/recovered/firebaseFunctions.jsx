// Recuperado de firebaseFunctions-CYYrLxmF.js; ver RECOVERY.md.
import { n as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import { firebaseApp } from "./App.jsx";
import { configureFunctionsEmulator } from "../config/firebase.js";
import { r as n } from "../vendor/firebase-functions-CkBZpTK1.js";
import { t as functionsSdk } from "../vendor/index.esm-CJC8GbWi.js";
var r = e({
    functions: () => i,
  }),
  i = n(firebaseApp, `us-central1`);
configureFunctionsEmulator(functionsSdk, i);
export { i as n, r as t };
