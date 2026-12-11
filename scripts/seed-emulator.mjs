import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { configureLocalEmulators } from "./local-emulators.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const projectId = "demo-promoweapp";
configureLocalEmulators();
const require = createRequire(path.join(root, "functions/package.json"));
const admin = require("firebase-admin");
admin.initializeApp({ projectId, databaseURL: `https://${projectId}-default-rtdb.firebaseio.com`, storageBucket: `${projectId}.appspot.com` });
const auth = admin.auth();
const db = admin.firestore();
const password = "LocalPrueba2026!Segura";
const accounts = [
  { uid: "test-admin", email: "admin@promoweapp.test", displayName: "Administrador de prueba", role: "administrador", verified: true },
  { uid: "test-editor", email: "editor@promoweapp.test", displayName: "Editor de prueba", role: "editor", verified: false },
  { uid: "test-viewer", email: "viewer@promoweapp.test", displayName: "Visitante de prueba", role: "visualizador", verified: true },
  { uid: "test-unverified", email: "no-verificado@promoweapp.test", displayName: "Administrador sin verificar", role: "administrador", verified: false },
];
for (const item of accounts) {
  try { await auth.createUser({ uid: item.uid, email: item.email, password, displayName: item.displayName, emailVerified: item.verified }); }
  catch (error) { if (error.code !== "auth/uid-already-exists") throw error; }
  await auth.setCustomUserClaims(item.uid, { role: item.role === "administrador" && !item.verified ? "visualizador" : item.role });
  await db.doc(`usersPublic/${item.uid}`).set({ uid: item.uid, displayName: item.displayName, role: item.role, active: true, createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
  await db.doc(`usersPrivate/${item.uid}`).set({ uid: item.uid, email: item.email, createdAt: admin.firestore.FieldValue.serverTimestamp(), updatedAt: admin.firestore.FieldValue.serverTimestamp() });
}
const contentFixture = process.env.PROMOWEAPP_DEMO_CONTENT_FILE
  ? path.resolve(process.env.PROMOWEAPP_DEMO_CONTENT_FILE)
  : path.join(root, "scripts/fixtures/shared-content-demo.json");
const snapshot = JSON.parse(await fs.readFile(contentFixture, "utf8"));
await admin.database().ref("content").set(snapshot);
await db.doc("mensajes_contacto/test-message").set({ nombre: "Persona de prueba", correo: "persona@promoweapp.test", mensaje: "Mensaje creado solamente en el emulador local.", createdAt: admin.firestore.FieldValue.serverTimestamp(), status: "nuevo" });
await db.doc("resenas_turisticas/test-review").set({ nombre: "Visitante de prueba", tipoObjetivo: "destino", objetivoId: "test-destino", objetivoNombre: "Destino de prueba", isla: "Jambelí", calificacion: 5, opinion: "Reseña de prueba exclusivamente local.", estado: "pendiente", createdAt: admin.firestore.FieldValue.serverTimestamp() });
await db.doc("encuestas_satisfaccion/test-survey").set({ nombre: "Visitante de prueba", estado: "registrada", otp_verified: false, isla: "Jambelí", createdAt: admin.firestore.FieldValue.serverTimestamp(), answers: { general: 5 } });
const output = path.join(root, "recovery/private/emulator-accounts.json");
await fs.mkdir(path.dirname(output), { recursive: true });
await fs.writeFile(output, JSON.stringify({ projectId, password, accounts }, null, 2));
console.log(JSON.stringify({ project: projectId, localAccounts: accounts.length, publicContentSeeded: true }));
await admin.app().delete();
