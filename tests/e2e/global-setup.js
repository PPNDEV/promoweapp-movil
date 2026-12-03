import { createRequire } from "node:module";
import process from "node:process";

const require = createRequire(import.meta.url);
const admin = require("../../functions/node_modules/firebase-admin");

const PROJECT_ID = "demo-visit-santa-rosa";
const ADMIN_UID = "admin-e2e";

async function clearCollection(database, collectionName) {
  const snapshot = await database.collection(collectionName).get();
  if (snapshot.empty) return;
  const batch = database.batch();
  snapshot.docs.forEach((document) => batch.delete(document.ref));
  await batch.commit();
}

export default async function globalSetup() {
  if (!process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error(
      "Los E2E deben ejecutarse con `npm run test:e2e` para iniciar los emuladores Firebase.",
    );
  }

  const app =
    admin.apps[0] ||
    admin.initializeApp({
      projectId: PROJECT_ID,
      databaseURL: `https://${PROJECT_ID}-default-rtdb.firebaseio.com`,
    });
  const auth = app.auth();
  const firestore = app.firestore();
  const realtimeDatabase = app.database();

  const existingUsers = await auth.listUsers();
  if (existingUsers.users.length) {
    await auth.deleteUsers(existingUsers.users.map((user) => user.uid));
  }
  await Promise.all([
    clearCollection(firestore, "usersPublic"),
    clearCollection(firestore, "usersPrivate"),
    clearCollection(firestore, "adminAudit"),
    realtimeDatabase.ref().set(null),
  ]);

  await auth.createUser({
    uid: ADMIN_UID,
    email: "admin.e2e@example.com",
    password: "ValidPassword123!",
    displayName: "Administración E2E",
    emailVerified: false,
  });
  await auth.setCustomUserClaims(ADMIN_UID, { role: "administrador" });
  await firestore.collection("usersPublic").doc(ADMIN_UID).set({
    displayName: "Administración E2E",
    role: "administrador",
    active: true,
    requestStatus: "approved",
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  await realtimeDatabase.ref().update({
    "content/heroSlides/hero-e2e": {
      id: "hero-e2e",
      imagen: "/hero1.png",
      active: true,
      order: 0,
    },
    "content/siteSettings/stats/published": {
      value: 3,
      label: "Publicaciones verificadas",
    },
    "content/siteSettings/place": {
      name: "Promoweapp",
      eyebrow: "Descubre Santa Rosa",
      activitiesTitle: "Experiencias publicadas",
      description: "Información turística oficial cargada desde Firebase.",
      province: { value: "El Oro", label: "Provincia" },
    },
    "content/siteSettings/contact": {
      address: "Santa Rosa, El Oro",
      phone: "+593 7 000 0000",
      email: "turismo@santarosa.gob.ec",
      schedule: "Lunes a viernes",
    },
    "content/actividades/listado/kayak-e2e": {
      id: "kayak-e2e",
      nombre: "Kayak E2E",
      descripcion: "Recorrido verificado por los manglares.",
      imagen: "/hero2.png",
      thumbnail: "/hero2.png",
      isla: "Jambelí",
      lat: -3.235,
      lng: -80.115,
      active: true,
    },
    "content/destinos/listado/destino-e2e": {
      id: "destino-e2e",
      nombre: "Destino E2E",
      descripcion: "Destino publicado desde Firebase.",
      imagen: "/hero1.png",
      isla: "Jambelí",
      lat: -3.24,
      lng: -80.12,
      active: true,
    },
    "content/listings/gastronomia/restaurante-e2e": {
      id: "restaurante-e2e",
      nombre: "Restaurante E2E",
      descripcion: "Negocio aprobado y publicado.",
      imagen: "/hero2.png",
      isla: "Jambelí",
      lat: -3.245,
      lng: -80.125,
      active: true,
      ownerUid: "editor-e2e",
    },
    "content/comoLlegar/rutas/ruta-e2e": {
      id: "ruta-e2e",
      nombre: "Ruta marítima E2E",
      descripcion: "Ruta oficial publicada.",
      active: true,
    },
    "contentPending/pending-e2e": {
      nodeKey: "actividades",
      kind: "listing",
      targetId: "actividad-aprobada-e2e",
      ownerUid: "editor-e2e",
      createdAt: Date.now(),
      data: {
        nombre: "Actividad pendiente E2E",
        descripcion: "No debe aparecer antes de ser aprobada.",
        imagen: "/hero2.png",
        isla: "Jambelí",
        active: true,
      },
    },
  });
}
