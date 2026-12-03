const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const { createRequire } = require("node:module");
const admin = createRequire(require.resolve("../src/admin"))("firebase-admin");
const { getRtdb } = require("../src/lib/rtdb");

const projectId = process.env.GCLOUD_PROJECT || "";
if (!projectId.startsWith("demo-") ||
    !process.env.FIRESTORE_EMULATOR_HOST ||
    !process.env.FIREBASE_DATABASE_EMULATOR_HOST) {
  throw new Error("Este caso solo se ejecuta en emuladores de un proyecto demo.");
}

admin.initializeApp({ projectId });
const functions = require("../src/admin");
const editor = { uid: "editor-lifecycle", token: {} };
const administrator = { uid: "admin-lifecycle", token: {} };
const otherEditor = { uid: "another-editor-lifecycle", token: {} };
const db = admin.firestore();
const database = getRtdb(admin);

before(async () => {
  await Promise.all([editor, administrator, otherEditor].map(({ uid }) =>
    db.collection("usersPublic").doc(uid).set({
      active: true,
      role: uid === administrator.uid ? "administrador" : "editor",
    }),
  ));
});

after(async () => {
  await Promise.all(admin.apps.map((app) => app.delete()));
});

test("los reintentos mantienen una sola publicación y el editor ve su resolución", async () => {
  const item = {
    kind: "listing",
    nodeKey: "gastronomia",
    id: "editor-lifecycle-draft",
    itemData: { nombre: "Publicación de prueba" },
    submissionId: "demo-editor-draft-001",
  };
  await functions.adminUpsertContent.run({ auth: editor, data: item });
  await functions.adminUpsertContent.run({ auth: editor, data: item });
  const own = () => functions.editorListSubmissions.run({ auth: editor });
  const { submissions } = await own();
  assert.equal(submissions.length, 1);
  assert.equal(submissions[0].estado, "pendiente");
  assert.deepEqual(await functions.editorListSubmissions.run({ auth: otherEditor }), { submissions: [] });
  const pendingId = submissions[0].id;
  await assert.rejects(functions.aprobarPublicacion.run({ auth: editor, data: { pendingId } }), {
    code: "permission-denied",
  });
  await functions.rechazarPublicacion.run({ auth: administrator, data: { pendingId, reason: "Actualizar horario" } });
  await functions.adminUpsertContent.run({ auth: editor, data: item });
  const rejected = (await own()).submissions;
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0].estado, "rechazado");
  assert.equal(rejected[0].reason, "Actualizar horario");

  await functions.adminUpsertContent.run({ auth: editor, data: { ...item, submissionId: "demo-editor-draft-002" } });
  const replacement = (await own()).submissions.find((entry) => entry.estado === "pendiente");
  await functions.aprobarPublicacion.run({ auth: administrator, data: { pendingId: replacement.id } });
  const published = await database.ref(`content/listings/gastronomia/${item.id}`).get();
  assert.equal(published.val().nombre, item.itemData.nombre);
  assert.equal(published.val().ownerUid, editor.uid);
  assert.equal((await own()).submissions.find((entry) => entry.id === replacement.id).estado, "aprobado");
});
