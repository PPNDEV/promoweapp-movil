// Esta configuración pública se recuperó de la web publicada. No es una cuenta
// de servicio ni contiene credenciales administrativas.
import localEmulatorConfig from "../../../firebase.emulators.json";
export const useFirebaseEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === "true";
if (useFirebaseEmulators && !isLocalPreview()) {
  throw new Error("El entorno de pruebas Firebase sólo puede abrirse en loopback.");
}
export const emulatorProjectId = "demo-promoweapp";
export const emulatorHost = "127.0.0.1";
export const emulatorPorts = Object.fromEntries(
  ["auth", "firestore", "database", "functions", "storage"].map(name => [name, localEmulatorConfig.emulators[name].port]),
);
const connectedEmulators = import.meta.hot ? (import.meta.hot.data.connectedEmulators ||= new WeakSet()) : new WeakSet();
function connectOnce(instance, connect) {
  if (useFirebaseEmulators && !connectedEmulators.has(instance)) {
    connect();
    connectedEmulators.add(instance);
  }
}

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyC2UXyhlpb4FyyxQCS8OyqBpN2P2Uw9vUE",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "promoweapp.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "promoweapp",
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://promoweapp-default-rtdb.firebaseio.com",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "promoweapp.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "668360803552",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:668360803552:web:421fd2102b917442d77c85",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-5JS9X2EY7S",
};
if (useFirebaseEmulators) {
  Object.assign(firebaseConfig, {
    apiKey: "demo-promoweapp-public-test-key",
    projectId: emulatorProjectId,
    authDomain: "localhost",
    databaseURL: "https://demo-promoweapp-default-rtdb.firebaseio.com",
    storageBucket: "demo-promoweapp.appspot.com",
    appId: "1:000000000000:web:localtest",
    measurementId: undefined,
  });
}

export function configureAuthEmulator(sdk, auth) {
  connectOnce(auth, () => sdk.connectAuthEmulator(auth, `http://${emulatorHost}:${emulatorPorts.auth}`, { disableWarnings: true }));
}
export function configureDatabaseEmulator(sdk, database) {
  connectOnce(database, () => sdk.connectDatabaseEmulator(database, emulatorHost, emulatorPorts.database));
}
export function configureFirestoreEmulator(sdk, database) {
  connectOnce(database, () => sdk.connectFirestoreEmulator(database, emulatorHost, emulatorPorts.firestore));
}
export function configureFunctionsEmulator(sdk, functions) {
  connectOnce(functions, () => sdk.connectFunctionsEmulator(functions, emulatorHost, emulatorPorts.functions));
}
export function configureStorageEmulator(connect, storage) {
  connectOnce(storage, () => connect(storage, emulatorHost, emulatorPorts.storage));
}
export function rtdbRestUrl(path) {
  if (useFirebaseEmulators) return `http://${emulatorHost}:${emulatorPorts.database}/${path}.json?ns=${emulatorProjectId}-default-rtdb`;
  return `${firebaseConfig.databaseURL.replace(/\/$/, "")}/${path}.json`;
}
export function emulatorFunctionUrl(name) {
  return useFirebaseEmulators ? `http://${emulatorHost}:${emulatorPorts.functions}/${emulatorProjectId}/us-central1/${name}` : null;
}
export function captchaSiteKey(productionKey) {
  return useFirebaseEmulators ? "1x00000000000000000000AA" : productionKey;
}

// Evita contabilizar visitas al abrir la recuperación en desarrollo o preview.
// Fuera de loopback se conserva el comportamiento del sitio desplegado.
export function isLocalPreview() {
  return typeof window !== "undefined" &&
    ["localhost", "127.0.0.1", "::1", "[::1]"].includes(window.location.hostname);
}
