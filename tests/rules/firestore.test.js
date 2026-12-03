import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { get as getDatabaseValue, ref as databaseRef, set as setDatabaseValue } from "firebase/database";
import { getBytes, ref as storageRef, uploadString } from "firebase/storage";

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-visit-santa-rosa",
    firestore: { rules: fs.readFileSync("firestore.rules", "utf8") },
    database: { rules: fs.readFileSync("database.rules.json", "utf8") },
    storage: { rules: fs.readFileSync("storage.rules", "utf8") },
  });
  await env.withSecurityRulesDisabled(async (context) => {
    await Promise.all([
      setDoc(doc(context.firestore(), "usersPublic/admin"), {
        displayName: "Admin", role: "administrador", active: true,
      }),
      setDoc(doc(context.firestore(), "usersPublic/editor"), {
        displayName: "Editor", role: "editor", active: true,
      }),
      setDoc(doc(context.firestore(), "usersPublic/inactive-editor"), {
        displayName: "Editor inactivo", role: "editor", active: false,
      }),
    ]);
    await setDoc(doc(context.firestore(), "mensajes_contacto/one"), { correo: "privado@example.com" });
    await setDoc(doc(context.firestore(), "pushTokens/token-one"), {
      uid: "viewer",
      token: "ExpoPushToken[test]",
      active: true,
    });
    await setDoc(doc(context.firestore(), "pushCampaigns/campaign-one"), {
      status: "completed",
    });
    await setDatabaseValue(databaseRef(context.database(), "content/actividades/public-one"), {
      id: "public-one",
      nombre: "Actividad pública",
      active: true,
    });
    await setDatabaseValue(databaseRef(context.database(), "contentPending/pending-one"), {
      ownerUid: "editor",
      estado: "pendiente",
    });
    await uploadString(
      storageRef(context.storage(), "cms/editor/actividades/public-one/detail"),
      "image",
      "raw",
      { contentType: "image/png" },
    );
  });
});
after(async () => env?.cleanup());

test("un visitante autenticado no puede leer mensajes privados", async () => {
  const viewer = env.authenticatedContext("viewer", { role: "visualizador" });
  await assertFails(getDoc(doc(viewer.firestore(), "mensajes_contacto/one")));
});

test("un administrador activo puede leer mensajes", async () => {
  const admin = env.authenticatedContext("admin", { role: "administrador" });
  const snapshot = await assertSucceeds(getDoc(doc(admin.firestore(), "mensajes_contacto/one")));
  assert.equal(snapshot.exists(), true);
});

test("tokens y campañas push no tienen acceso directo ni para administradores", async () => {
  const admin = env.authenticatedContext("admin", { role: "administrador" });
  await assertFails(getDoc(doc(admin.firestore(), "pushTokens/token-one")));
  await assertFails(getDoc(doc(admin.firestore(), "pushCampaigns/campaign-one")));
});

test("RTDB expone contenido publicado pero nunca permite escritura directa", async () => {
  const visitor = env.unauthenticatedContext();
  const snapshot = await assertSucceeds(
    getDatabaseValue(databaseRef(visitor.database(), "content/actividades/public-one")),
  );
  assert.equal(snapshot.val().nombre, "Actividad pública");

  const admin = env.authenticatedContext("admin", { role: "administrador" });
  await assertFails(
    setDatabaseValue(databaseRef(admin.database(), "content/actividades/direct-write"), {
      nombre: "No permitido",
    }),
  );
});

test("solo administradores pueden leer contentPending", async () => {
  const visitor = env.unauthenticatedContext();
  const editor = env.authenticatedContext("editor", { role: "editor" });
  const admin = env.authenticatedContext("admin", { role: "administrador" });

  await assertFails(getDatabaseValue(databaseRef(visitor.database(), "contentPending/pending-one")));
  await assertFails(getDatabaseValue(databaseRef(editor.database(), "contentPending")));
  const snapshot = await assertSucceeds(
    getDatabaseValue(databaseRef(admin.database(), "contentPending/pending-one")),
  );
  assert.equal(snapshot.val().ownerUid, "editor");
});

test("Storage permite lectura pública y escritura del editor únicamente en su ruta", async () => {
  const visitor = env.unauthenticatedContext();
  const editor = env.authenticatedContext("editor", { role: "editor" });

  const bytes = await assertSucceeds(
    getBytes(storageRef(visitor.storage(), "cms/editor/actividades/public-one/detail")),
  );
  assert.ok(bytes.byteLength > 0);

  await assertSucceeds(
    uploadString(
      storageRef(editor.storage(), "cms/editor/actividades/owned/thumbnail"),
      "thumb",
      "raw",
      { contentType: "image/webp" },
    ),
  );
  await assertFails(
    uploadString(
      storageRef(editor.storage(), "cms/another-user/actividades/foreign/detail"),
      "image",
      "raw",
      { contentType: "image/png" },
    ),
  );
});

test("Storage bloquea editores inactivos, variantes inválidas y rutas legacy", async () => {
  const inactive = env.authenticatedContext("inactive-editor", { role: "editor" });
  const editor = env.authenticatedContext("editor", { role: "editor" });

  await assertFails(
    uploadString(
      storageRef(inactive.storage(), "cms/inactive-editor/actividades/item/detail"),
      "image",
      "raw",
      { contentType: "image/png" },
    ),
  );
  await assertFails(
    uploadString(
      storageRef(editor.storage(), "cms/editor/actividades/item/original"),
      "image",
      "raw",
      { contentType: "image/png" },
    ),
  );
  await assertFails(
    uploadString(
      storageRef(editor.storage(), "uploads/editor/image.png"),
      "image",
      "raw",
      { contentType: "image/png" },
    ),
  );
});
