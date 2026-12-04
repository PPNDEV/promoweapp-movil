import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { configureLocalEmulators, emulatorPorts, emulatorUrl, emulatorProjectId } from "./local-emulators.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
assert.equal(emulatorProjectId, "demo-promoweapp"); configureLocalEmulators();
const require = createRequire(path.join(root, "functions/package.json")), admin = require("firebase-admin");
const app = admin.initializeApp({ projectId: emulatorProjectId, databaseURL: `https://${emulatorProjectId}-default-rtdb.firebaseio.com` }, `rule-hardening-${Date.now()}`);
const db = app.firestore(), suffix = `services-rules-${Date.now().toString(36)}`, tokens = new Map();
const campaignsOnly = process.argv.includes("--campaigns-only");
const surveysOnly = process.argv.includes("--surveys-only");
const fixture = JSON.parse(await fs.readFile(path.join(root, "recovery/private/emulator-accounts.json"), "utf8")); assert.equal(fixture.projectId, emulatorProjectId);
const report = { projectId: emulatorProjectId, startedAt: new Date().toISOString(), environment: "Local Firebase demo emulators only; no production writes", checks: [], sourceHashes: Object.fromEntries(await Promise.all(["firestore.rules", "database.rules.json", "functions/src/admin.js", "functions/src/lib/editorialProjection.js", "scripts/verify-service-rule-hardening.mjs"].map(async file => [file, crypto.createHash("sha256").update(await fs.readFile(path.join(root, file))).digest("hex")])) ) };
async function request(url, options = {}) { const parsed = new URL(url); assert.equal(parsed.hostname, "127.0.0.1"); assert.equal(parsed.protocol, "http:"); assert.ok(Object.values(emulatorPorts).map(String).includes(parsed.port)); const response = await fetch(parsed, { ...options, redirect: "error", signal: AbortSignal.timeout(30000) }); return { status: response.status, body: await response.json().catch(() => null) }; }
const authHeader = uid => uid ? { authorization: `Bearer ${tokens.get(uid)}` } : {};
const callable = (name, data, uid = "test-admin") => request(`${emulatorUrl("functions")}/${emulatorProjectId}/us-central1/${name}`, { method: "POST", headers: { "content-type": "application/json", ...authHeader(uid) }, body: JSON.stringify({ data }) });
const document = (document, uid, field, value, method) => request(`${emulatorUrl("firestore")}/v1/projects/${emulatorProjectId}/databases/(default)/documents/${document}${field ? `?updateMask.fieldPaths=${field}` : ""}`, { method: method || (field ? "PATCH" : "GET"), headers: { "content-type": "application/json", ...authHeader(uid) }, ...(field ? { body: JSON.stringify({ fields: { [field]: value } }) } : {}) });
async function check(name, callback) { if ((campaignsOnly && !name.startsWith("campaign")) || (surveysOnly && !name.startsWith("survey"))) return; const started = Date.now(); try { const details = await callback(); report.checks.push({ name, passed: true, durationMs: Date.now() - started, ...details }); console.log(`PASS ${name}`); } catch (error) { report.checks.push({ name, passed: false, error: error.message.slice(0, 500) }); console.log(`FAIL ${name}: ${error.message.slice(0, 100)}`); } }
try {
  for (const account of fixture.accounts) { const response = await request(`${emulatorUrl("auth")}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: account.email, password: fixture.password, returnSecureToken: true }) }); assert.equal(response.status, 200); tokens.set(account.uid, response.body.idToken); }
  await check("privilege changes require callable even from administrator browser", async () => {
    assert.equal((await document("usersPublic/test-editor", "test-admin", "role", { stringValue: "administrador" })).status, 403);
    assert.equal((await document("usersPublic/test-editor", "test-editor", "active", { booleanValue: false })).status, 403);
    assert.equal((await document("usersPrivate/test-editor", "test-admin", "email", { stringValue: "ficticio@promoweapp.test" })).status, 403);
    const role = await callable("adminUpdateUserRole", { uid: "test-editor", role: "editor" }); assert.equal(role.status, 200);
    assert.equal((await db.doc("usersPublic/test-editor").get()).data().role, "editor");
    return { directRolePatch: 403, selfActivationPatch: 403, directPrivateProfilePatch: 403, administrativeRoleCallable: 200 };
  });
  await check("review status and deletion require callable while administrative moderation remains usable", async () => {
    const id = `${suffix}-review`; await db.doc(`resenas_turisticas/${id}`).set({ nombre: "Ensayo de permisos", objetivoId: suffix, objetivoNombre: "Lugar ficticio", tipoObjetivo: "establecimiento", isla: "Jambelí", opinion: "Reseña creada solamente en el entorno local de ensayo.", calificacion: 5, estado: "pendiente", fecha: admin.firestore.FieldValue.serverTimestamp() });
    assert.equal((await document(`resenas_turisticas/${id}`, "test-admin", "estado", { stringValue: "aprobada" })).status, 403);
    assert.equal((await document(`resenas_turisticas/${id}`, "test-admin", null, null, "DELETE")).status, 403);
    const accepted = await callable("adminUpdateReviewStatus", { id, estado: "aprobada", expectedEstado: "pendiente" }); assert.equal(accepted.status, 200);
    assert.equal((await db.doc(`resenas_turisticas/${id}`).get()).data().estado, "aprobada");
    assert.equal((await document(`resenas_turisticas/${id}`, null)).status, 200);
    return { reviewId: id, directStatusPatch: 403, directDelete: 403, administrativeModerationCallable: 200, approvedPublicRead: 200 };
  });
  await check("administrative submission index exists and excludes editor and anonymous readers", async () => {
    const pending = await callable("adminUpsertContent", { nodeKey: "gastronomia", kind: "listing", id: `${suffix}-listing`, expectedRevision: null, submissionId: `${suffix}-submission`, itemData: { nombre: "Ficha ficticia de permisos", descripcion: "Contenido de ensayo para la proyección administrativa privada.", active: true } }, "test-editor"); assert.equal(pending.status, 200);
    const id = pending.body.result.pendingId; assert.ok(id);
    assert.equal((await db.doc(`adminSubmissionIndex/${id}`).get()).exists, true);
    assert.equal((await document(`adminSubmissionIndex/${id}`, "test-admin")).status, 200);
    assert.equal((await document(`adminSubmissionIndex/${id}`, "test-editor")).status, 403);
    assert.equal((await document(`adminSubmissionIndex/${id}`, null)).status, 403);
    assert.equal((await document(`editorSubmissions/test-editor/submissions/${id}`, "test-editor")).status, 200);
    const rejected = await callable("rechazarPublicacion", { pendingId: id, reason: "Envío de ensayo resuelto para comprobar el índice de historial." }); assert.equal(rejected.status, 200);
    assert.equal((await db.doc(`adminSubmissionIndex/${id}`).get()).data().estado, "rechazado");
    return { pendingId: id, administratorRead: 200, editorRead: 403, anonymousRead: 403, ownEditorProjectionRead: 200, resolvedIndexUpdated: true };
  });
  await check("campaign history is administrator-readable and all client writes remain forbidden", async () => {
    const id = `${suffix}-campaign`, ref = db.doc(`pushCampaigns/${id}`);
    await ref.set({ title: "Campaña ficticia de permisos", body: "Documento de ensayo, sin envío al proveedor.", segment: "todos", status: "simulated", accepted: 0, rejected: 0, simulated: 0, total: 0, createdAt: admin.firestore.FieldValue.serverTimestamp() });
    await ref.collection("deliveries").doc("private-test-result").set({ status: "simulated", code: "demo-permissions-fixture" });
    assert.equal((await document(`pushCampaigns/${id}`, "test-admin")).status, 200);
    assert.equal((await document(`pushCampaigns/${id}`, "test-editor")).status, 403);
    assert.equal((await document(`pushCampaigns/${id}`, null)).status, 403);
    assert.equal((await document(`pushCampaigns/${id}`, "test-admin", "title", { stringValue: "Intento directo de modificación" })).status, 403);
    assert.equal((await document(`pushCampaigns/${id}`, "test-admin", null, null, "DELETE")).status, 403);
    assert.equal((await document(`pushCampaigns/${id}/deliveries/private-test-result`, "test-admin")).status, 403);
    return { fixtureId: id, fixtureTransport: "not-invoked", administratorRead: 200, editorRead: 403, anonymousRead: 403, clientUpdate: 403, clientDelete: 403, providerDetailsPrivate: 403 };
  });
  await check("survey responses reject raw client edits and deletions even for administrators", async () => {
    const responses = await db.collection("encuestas_satisfaccion").where("schemaVersion", "==", 2).limit(1).get();
    assert.equal(responses.empty, false, "An existing real demo response is required; do not create inconsistent counter fixtures.");
    const response = responses.docs[0], before = response.data();
    assert.equal((await document(`encuestas_satisfaccion/${response.id}`, "test-admin", "puntuacion", { integerValue: "1" })).status, 403);
    assert.equal((await document(`encuestas_satisfaccion/${response.id}`, "test-admin", null, null, "DELETE")).status, 403);
    const after = await response.ref.get(); assert.equal(after.exists, true); assert.equal(after.data().puntuacion, before.puntuacion);
    return { responseId: response.id, clientUpdate: 403, clientDelete: 403, responsePreserved: true, rawResponseOrCounterMutationsPerformed: false, administrativeDeletionCallable: "Covered separately by transactional survey-deletion-integration evidence" };
  });
} finally {
  report.finishedAt = new Date().toISOString(); report.passed = report.checks.filter(check => check.passed).length; report.failed = report.checks.length - report.passed;
  const output = path.join(root, `docs/shared-flows/evidence/${campaignsOnly ? "campaign-rule-hardening" : surveysOnly ? "survey-client-write-hardening" : "focused-rule-hardening"}.json`); await fs.mkdir(path.dirname(output), { recursive: true }); await fs.writeFile(output, JSON.stringify(report, null, 2)); await app.delete(); console.log(JSON.stringify({ passed: report.passed, failed: report.failed })); if (report.failed) process.exitCode = 1;
}
