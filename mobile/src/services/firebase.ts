import { initializeApp, getApps, getApp } from "firebase/app";
// @ts-ignore - Este es un falso positivo conocido en TypeScript con Firebase SDK
import { initializeAuth, getReactNativePersistence, getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getStorage, connectStorageEmulator } from "firebase/storage";
import { Platform } from "react-native";
import { securePersistence } from "./securePersistence";
import { publicFirebase } from "./productionConfig";

export const useFirebaseEmulators = process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS === 'true';
export const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST || (Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1');
export const firebaseProjectId = useFirebaseEmulators
  ? 'demo-promoweapp'
  : process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || publicFirebase.projectId;
const defaults = firebaseProjectId === publicFirebase.projectId ? publicFirebase : undefined;
const firebaseConfig = useFirebaseEmulators ? {
  apiKey: 'demo-promoweapp-api-key', projectId: firebaseProjectId,
  authDomain: 'demo-promoweapp.firebaseapp.com', databaseURL: 'https://demo-promoweapp-default-rtdb.firebaseio.com',
  storageBucket: 'demo-promoweapp.appspot.com', appId: '1:123456789:web:demo-promoweapp',
} : {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || defaults?.apiKey,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || defaults?.authDomain,
  projectId: firebaseProjectId,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL || defaults?.databaseURL,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || defaults?.storageBucket,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || defaults?.messagingSenderId,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || defaults?.appId,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || defaults?.measurementId,
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

let auth: any;
try {
  auth = Platform.OS === "web"
    ? getAuth(app)
    : initializeAuth(app, { persistence: getReactNativePersistence(securePersistence) });
} catch (error: any) {
  // Ignorar el error de hot reload
  if (error.code === 'auth/already-initialized') {
    auth = getAuth(app);
  } else {
    throw error;
  }
}

import { getDatabase, connectDatabaseEmulator } from "firebase/database";
import { getFunctions, connectFunctionsEmulator } from "firebase/functions";

export { auth };
export const db = getFirestore(app);
export const storage = getStorage(app);
export const rtdb = getDatabase(app);
export const functions = getFunctions(app, "us-central1");

if (useFirebaseEmulators) {
  // Demo project and explicit opt-in prevent accidental writes to production.
  connectAuthEmulator(auth, `http://${emulatorHost}:22099`, { disableWarnings: true });
  connectFirestoreEmulator(db, emulatorHost, 22080);
  connectDatabaseEmulator(rtdb, emulatorHost, 22000);
  connectStorageEmulator(storage, emulatorHost, 22199);
  connectFunctionsEmulator(functions, emulatorHost, 22001);
}

export default app;
