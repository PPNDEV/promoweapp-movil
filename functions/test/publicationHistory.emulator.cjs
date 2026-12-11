// Opt-in integration check; never imported by the unit-test glob.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { contentRevision } = require("../src/lib/publicationHistory");

async function main() {
  const config = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../firebase.emulators.json"), "utf8")).emulators;
  const project = "demo-promoweapp";
  for (const key of ["auth", "database", "functions"]) assert.equal(config[key].host, "127.0.0.1");
  process.env.FIREBASE_DATABASE_EMULATOR_HOST = `127.0.0.1:${config.database.port}`;
  const { initializeApp, deleteApp } = require("firebase-admin/app");
  const { getDatabase } = require("firebase-admin/database");
  const app = initializeApp({ projectId: project, databaseURL: `https://${project}-default-rtdb.firebaseio.com` }, `history-test-${Date.now()}`);
  const database = getDatabase(app);
  const call = async (name, data, token) => {
    const response = await fetch(`http://127.0.0.1:${config.functions.port}/${project}/us-central1/${name}`, {
      method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ data }),
    });
    return { status: response.status, body: await response.json() };
  };
  const signIn = async (email) => {
    const response = await fetch(`http://127.0.0.1:${config.auth.port}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-promoweapp-key`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: "LocalPrueba2026!Segura", returnSecureToken: true }),
    });
    const body = await response.json();
    assert.equal(response.status, 200, "local fixture account must exist; run seed:emulators first");
    return body.idToken;
  };
  const assertOK = (response) => {
    assert.equal(response.status, 200, JSON.stringify(response.body));
    return response.body.result;
  };
  const adminToken = await signIn("admin@promoweapp.test");
  const editorToken = await signIn("editor@promoweapp.test");
  const ids = new Set();
  const pendingIds = new Set();
  const results = [];
  try {
    const section = assertOK(await call("adminGetContentState", { kind: "section", nodeKey: "comoLlegar" }, adminToken));
    assert.equal(section.revision, contentRevision(section.data));
    results.push("same-snapshot section data/revision");

    const submitted = assertOK(await call("adminUpsertContent", {
      kind: "listing", nodeKey: "destinos", itemData: { nombre: "Ensayo de publicación moderada" }, expectedRevision: null,
    }, editorToken));
    ids.add(submitted.id);
    const allPending = (await database.ref("contentPending").get()).val() || {};
    const pendingId = Object.keys(allPending).find((id) => allPending[id].targetId === submitted.id);
    assert.ok(pendingId);
    pendingIds.add(pendingId);
    const approved = assertOK(await call("aprobarPublicacion", { pendingId, expectedRevision: null }, adminToken));
    const target = { kind: "listing", nodeKey: "destinos", id: submitted.id };
    const stored = (await database.ref(`content/listings/destinos/${submitted.id}`).get()).val();
    assert.equal(approved.revision, contentRevision(stored));
    assert.equal(typeof stored.createdAt, "number");
    assert.equal((await database.ref(`contentPending/${pendingId}`).get()).exists(), false);
    const version = assertOK(await call("adminGetContentVersion", { ...target, versionId: approved.versionId }, adminToken));
    assert.equal(version.version.actorName, "Administrador de prueba");
    assert.ok(Number.isFinite(version.version.createdAt));
    assert.deepEqual(version.version.after, stored);
    results.push("approval + pending removal + history atomic; timestamps/revision match stored record");

    const editedPending = assertOK(await call("adminUpsertContent", {
      ...target, itemData: { nombre: "Propuesta anterior del editor" }, expectedRevision: approved.revision,
    }, editorToken));
    assert.equal(editedPending.pending, true);
    const again = (await database.ref("contentPending").get()).val() || {};
    const obsoleteId = Object.keys(again).find((id) => again[id].targetId === submitted.id);
    pendingIds.add(obsoleteId);
    const adminEdit = assertOK(await call("adminUpsertContent", {
      ...target, itemData: { nombre: "Versión posterior del administrador" }, expectedRevision: approved.revision,
    }, adminToken));
    const obsoleteApproval = await call("aprobarPublicacion", { pendingId: obsoleteId, expectedRevision: adminEdit.revision }, adminToken);
    assert.equal(obsoleteApproval.status, 409, JSON.stringify(obsoleteApproval.body));
    assert.equal(obsoleteApproval.body.error.details.reason, "pending-content-conflict");
    assert.equal((await database.ref(`content/listings/destinos/${submitted.id}/nombre`).get()).val(), "Versión posterior del administrador");
    assert.equal((await database.ref(`contentPending/${obsoleteId}`).get()).exists(), true);
    results.push("approval rejects editor base superseded by newer admin edit");

    const editorState = assertOK(await call("adminGetContentState", target, editorToken));
    assert.equal(editorState.revision, adminEdit.revision);
    for (const name of ["adminListContentHistory", "adminGetContentVersion", "adminRestoreContentVersion"]) {
      const denied = await call(name, { ...target, versionId: approved.versionId, expectedRevision: adminEdit.revision }, editorToken);
      assert.equal(denied.status, 403);
    }
    assert.equal((await call("adminGetContentState", { kind: "section", nodeKey: "destinos" }, editorToken)).status, 403);
    results.push("editor own-state permitted, history and whole-section state denied");
    console.log(JSON.stringify({ success: true, project, groups: results.length, results }, null, 2));
  } finally {
    const root = (await database.ref().get()).val() || {};
    const updates = {};
    for (const id of ids) updates[`content/listings/destinos/${id}`] = null;
    for (const id of pendingIds) if (id) updates[`contentPending/${id}`] = null;
    for (const [versionId, entry] of Object.entries(root.contentHistory || {})) {
      if (ids.has(entry.id)) updates[`contentHistory/${versionId}`] = null;
    }
    if (Object.keys(updates).length) await database.ref().update(updates);
    await deleteApp(app);
  }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
