import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import { configureLocalEmulators, emulatorPorts, emulatorUrl, emulatorProjectId } from "./local-emulators.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
assert.equal(emulatorProjectId, "demo-promoweapp");
configureLocalEmulators();
const require = createRequire(path.join(root, "functions/package.json"));
const admin = require("firebase-admin");
const app = admin.initializeApp({ projectId: emulatorProjectId, databaseURL: `https://${emulatorProjectId}-default-rtdb.firebaseio.com` }, `shared-services-${Date.now()}`);
const db = app.firestore(), auth = app.auth(), rtdb = app.database();
const fixtures = JSON.parse(await fs.readFile(path.join(root, "recovery/private/emulator-accounts.json"), "utf8"));
assert.equal(fixtures.projectId, emulatorProjectId);
const prefix = `services-${Date.now().toString(36)}`;
const only = process.argv.find(value => value.startsWith("--only="))?.slice(7);
const previousReport = only ? await fs.readFile(path.join(root, "docs/shared-flows/evidence/services-integration.json"), "utf8").then(JSON.parse).catch(() => null) : null;
const report = { schemaVersion: 1, projectId: emulatorProjectId, prefix, startedAt: new Date().toISOString(), environment: "Local Firebase Auth/Functions/Firestore/RTDB emulators; no production writes", region: "us-central1", checks: [], limitations: ["HTTP and callable clients run from Node against local emulators; this is not physical Android/iOS or browser interaction proof.", "Mail and push transports are simulated. Provider acceptance and device delivery are not accredited.", "No global emulator reset or cleanup of another run's fixtures is performed."] };
const files = ["functions/src/index.js", "functions/src/handlers/survey.js", "functions/src/handlers/editorRequests.js", "functions/src/handlers/reviews.js", "functions/src/pushNotifications.js", "functions/src/lib/adminAuth.js", "functions/src/lib/reviewModeration.js", "firestore.rules", "database.rules.json", "scripts/verify-shared-services.mjs"];
report.version = { kind: "uncommitted-source-fingerprint", files: Object.fromEntries(await Promise.all(files.map(async name => [name, crypto.createHash("sha256").update(await fs.readFile(path.join(root, name))).digest("hex")])) ) };
report.version.fingerprint = crypto.createHash("sha256").update(JSON.stringify(report.version.files)).digest("hex");
const tokens = new Map(), privateAccounts = [];
const functionBase = `${emulatorUrl("functions")}/${emulatorProjectId}/us-central1`;
async function request(url, options = {}) {
  const parsed = new URL(url);
  assert.equal(parsed.protocol, "http:"); assert.equal(parsed.hostname, "127.0.0.1"); assert.ok(Object.values(emulatorPorts).map(String).includes(parsed.port));
  const response = await fetch(parsed, { ...options, redirect: "error", signal: AbortSignal.timeout(30000) });
  const text = await response.text(); let body;
  try { body = JSON.parse(text); } catch { body = null; }
  return { status: response.status, body, requestId: response.headers.get("x-request-id") };
}
const bearer = uid => uid ? { authorization: `Bearer ${tokens.get(uid)}` } : {};
const callable = (name, data = {}, uid = "test-admin") => request(`${functionBase}/${name}`, { method: "POST", headers: { "content-type": "application/json", ...bearer(uid) }, body: JSON.stringify({ data }) });
const http = (name, body, suffix, extra = {}) => request(`${functionBase}/${name}`, { method: "POST", headers: { "content-type": "application/json", origin: "https://promoweapp.web.app", "x-request-id": `${prefix}-${suffix}`, "user-agent": "PromoweappLocalIntegration/1.0", ...extra }, body: JSON.stringify(body) });
const document = (collection, id, uid, method = "GET", fields) => request(`${emulatorUrl("firestore")}/v1/projects/${emulatorProjectId}/databases/(default)/documents/${collection}/${id}${method === "PATCH" ? "?updateMask.fieldPaths=leido" : ""}`, { method, headers: { "content-type": "application/json", ...bearer(uid) }, ...(fields ? { body: JSON.stringify({ fields }) } : {}) });
async function login(email, password, uid) {
  const result = await request(`${emulatorUrl("auth")}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
  if (result.status === 200) tokens.set(uid || result.body.localId, result.body.idToken);
  return result;
}
async function check(name, requirements, callback) {
  if (only && !name.includes(only)) return;
  const started = performance.now();
  try { const detail = await callback(); report.checks.push({ name, requirements, passed: true, durationMs: Math.round(performance.now() - started), ...detail }); console.log(`PASS ${name}`); }
  catch (error) { report.checks.push({ name, requirements, passed: false, durationMs: Math.round(performance.now() - started), error: String(error.message || "Check failed").slice(0, 600) }); console.log(`FAIL ${name}: ${String(error.message).slice(0, 180)}`); }
}
async function eventually(callback, timeout = 15000) {
  const started = Date.now(); let last;
  while (Date.now() - started < timeout) { try { return await callback(); } catch (error) { last = error; await new Promise(resolve => setTimeout(resolve, 200)); } }
  throw last || Error("Projection did not become visible within local test timeout");
}
function fakeCedula(seed) {
  const first = `071${String(seed % 1000000).padStart(6, "0")}`;
  const sum = [2, 1, 2, 1, 2, 1, 2, 1, 2].reduce((total, factor, index) => { const product = Number(first[index]) * factor; return total + (product > 9 ? product - 9 : product); }, 0);
  return first + String((10 - sum % 10) % 10);
}
const password = `Ensayo-${crypto.randomBytes(12).toString("hex")}!`;
const newAccount = number => ({ email: `${prefix}-${number}@promoweapp.test`, password, nombre: `Persona de ensayo ${number}`, ruc: fakeCedula(Date.now() % 1000000 + number) + "001", negocio: `Negocio ficticio ${prefix}-${number}`, isla: "Jambelí", categoria: "gastronomia", telefono: "", captchaToken: "emulator-only-pass" });
async function registerEditor(number) {
  const payload = newAccount(number);
  const response = await callable("solicitarCuentaEditor", payload, null);
  assert.equal(response.status, 200, "Editor request must be accepted in local demo");
  const user = await auth.getUserByEmail(payload.email);
  privateAccounts.push({ uid: user.uid, email: payload.email, password });
  return { uid: user.uid, email: payload.email, result: response.body.result };
}
let responseId, approvedReviewId, rejectedReviewId, approvedEditor, rejectedEditor, guestPush, editorPush, webPush;
const targetId = `${prefix}-place`, anonymousInstallation = `${prefix}-survey-installation`;
const survey = { action: "submit_anonymous", surveyId: "satisfaccion-v1", installationId: anonymousInstallation, answers: { usability: 5, design: 4, information: 3, foundInformation: "si" }, captchaToken: "emulator-only-pass", locale: "es" };

try {
  for (const fixture of fixtures.accounts) assert.equal((await login(fixture.email, fixtures.password, fixture.uid)).status, 200, "Seed account sign-in must succeed");
  await check("anonymous survey concurrent deduplication and exact statistics delta", ["RF-TUR-06", "RF-ADM-05", "CP-005", "CP-014", "RNF-08"], async () => {
    const before = (await db.doc("surveyStatistics/satisfaccion-v1").get()).data() || {};
    const results = await Promise.all([http("submitSurvey", survey, "survey-a"), http("submitSurvey", survey, "survey-b")]);
    assert.deepEqual(results.map(result => result.status).sort(), [200, 409]);
    const accepted = results.find(result => result.status === 200); responseId = accepted.body.responseId;
    const after = (await db.doc("surveyStatistics/satisfaccion-v1").get()).data();
    assert.equal(after.total, Number(before.total || 0) + 1);
    for (const [key, value] of Object.entries(survey.answers)) assert.equal(after.questions[key][String(value)], Number(before.questions?.[key]?.[String(value)] || 0) + 1);
    return { httpStatuses: [200, 409], responseId, correlatedRequestId: accepted.requestId, totalDelta: 1, eachAnswerDelta: 1 };
  });
  await check("anonymous survey has no personal data or raw installation and restricted statistics", ["RF-TUR-06", "RF-ADM-05", "RNF-08"], async () => {
    assert.ok(responseId);
    const record = (await db.doc(`encuestas_satisfaccion/${responseId}`).get()).data();
    for (const key of ["nombre", "cedula", "email", "phone", "telefono", "installationId", "session_id", "contact_hash"]) assert.equal(Object.hasOwn(record, key), false, `Anonymous field must be absent: ${key}`);
    const refs = await db.collection("surveyDedup").where("responseId", "==", responseId).get(); assert.equal(refs.size, 1);
    assert.equal(JSON.stringify(refs.docs[0].data()).includes(anonymousInstallation), false); assert.match(refs.docs[0].id, /^[a-f0-9]{64}$/);
    assert.equal((await document("surveyStatistics", "satisfaccion-v1", "test-admin")).status, 200);
    assert.equal((await document("surveyStatistics", "satisfaccion-v1", "test-viewer")).status, 403);
    assert.equal((await document("surveyStatistics", "satisfaccion-v1", null)).status, 403);
    const invalid = await http("submitSurvey", { ...survey, installationId: `${prefix}-other-survey-install`, nombre: "Unexpected field" }, "survey-pii"); assert.equal(invalid.status, 400);
    return { personalFieldsAbsent: true, rawInstallationAbsent: true, protectedDedup: true, admin: 200, viewer: 403, anonymous: 403, personalPayloadRejected: 400 };
  });
  await check("reviews from web/mobile contract share pending queue and reject duplicate", ["RF-TUR-05", "CP-004", "CP-013"], async () => {
    const payload = number => ({ nombre: `Visitante ficticio ${number}`, cedula: fakeCedula(100000 + number), tipoObjetivo: "establecimiento", objetivoId: targetId, objetivoNombre: "Lugar ficticio de integración", isla: "Jambelí", calificacion: number === 1 ? 5 : 1, opinion: "Esta es una reseña ficticia creada para verificar el servicio compartido." });
    const first = await http("submitReview", payload(1), "review-web"); assert.equal(first.status, 201); approvedReviewId = first.body.reviewId;
    const duplicate = await http("submitReview", payload(1), "review-duplicate"); assert.equal(duplicate.status, 409);
    const second = await http("submitReview", payload(2), "review-mobile"); assert.equal(second.status, 201); rejectedReviewId = second.body.reviewId;
    assert.equal((await document("resenas_turisticas", approvedReviewId, null)).status, 403);
    assert.equal((await db.doc(`resenas_turisticas/${approvedReviewId}`).get()).data().estado, "pendiente");
    return { statuses: [201, 409, 201], reviewIds: [approvedReviewId, rejectedReviewId], pendingPublicRead: 403 };
  });
  await check("review moderation reason is private and average excludes rejected", ["RF-ADM-03", "RF-TUR-05", "CP-013"], async () => {
    assert.ok(approvedReviewId && rejectedReviewId);
    const accepted = await callable("adminUpdateReviewStatus", { id: approvedReviewId, estado: "aprobada", expectedEstado: "pendiente" }); assert.equal(accepted.status, 200);
    const missing = await callable("adminUpdateReviewStatus", { id: rejectedReviewId, estado: "rechazada" }); assert.equal(missing.status, 400);
    const rejected = await callable("adminUpdateReviewStatus", { id: rejectedReviewId, estado: "rechazada", expectedEstado: "pendiente", reason: "Falta contenido útil para la visita; ensayo de moderación." }); assert.equal(rejected.status, 200);
    const privateRecord = (await db.doc(`reviewModeration/${rejectedReviewId}`).get()).data(); assert.ok(privateRecord.reason);
    assert.equal((await document("reviewModeration", rejectedReviewId, null)).status, 403); assert.equal((await document("reviewModeration", rejectedReviewId, "test-viewer")).status, 403);
    const rejectedRecord = (await db.doc(`resenas_turisticas/${rejectedReviewId}`).get()).data(); assert.equal(Object.hasOwn(rejectedRecord, "reason"), false);
    const queryBody = { structuredQuery: { from: [{ collectionId: "resenas_turisticas" }], where: { compositeFilter: { op: "AND", filters: [{ fieldFilter: { field: { fieldPath: "estado" }, op: "EQUAL", value: { stringValue: "aprobada" } } }, { fieldFilter: { field: { fieldPath: "objetivoId" }, op: "EQUAL", value: { stringValue: targetId } } }] } } } };
    const outcomes = [];
    for (const uid of [null, "test-viewer"]) { const result = await request(`${emulatorUrl("firestore")}/v1/projects/${emulatorProjectId}/databases/(default)/documents:runQuery`, { method: "POST", headers: { "content-type": "application/json", ...bearer(uid) }, body: JSON.stringify(queryBody) }); assert.equal(result.status, 200); const documents = result.body.filter(entry => entry.document); assert.equal(documents.length, 1); const mean = documents.reduce((sum, entry) => sum + Number(entry.document.fields.calificacion.integerValue), 0) / documents.length; assert.equal(mean, 5); outcomes.push({ client: uid ? "authenticated-visitor" : "public-visitor", count: documents.length, average: mean }); }
    const repeat = await callable("adminUpdateReviewStatus", { id: approvedReviewId, estado: "aprobada" }); assert.equal(repeat.body.result.replayed, true);
    return { rejectedReasonPrivate: true, missingReason: 400, replayedDecision: true, queries: outcomes };
  });
  await check("editor request inactive then activation synchronizes Auth profile claims mirror audit", ["RF-EDI-01", "RF-EDI-02", "RF-ADM-02", "CP-008", "CP-015"], async () => {
    approvedEditor = await registerEditor(1);
    const user = await auth.getUser(approvedEditor.uid), profile = (await db.doc(`usersPublic/${user.uid}`).get()).data();
    assert.equal(user.disabled, true); assert.equal(profile.active, false); assert.equal(profile.requestStatus, "pendiente_ruc"); assert.equal(approvedEditor.result.status, "pendiente_ruc");
    assert.equal((await login(approvedEditor.email, password, user.uid)).status, 400);
    assert.equal((await db.doc(`adminNotifications/editor-request-${user.uid}`).get()).exists, true);
    const approved = await callable("aprobarSolicitudEditor", { uid: user.uid }); assert.equal(approved.status, 200);
    const active = await auth.getUser(user.uid); assert.equal(active.disabled, false); assert.equal(active.customClaims.role, "editor");
    assert.equal((await db.doc(`usersPublic/${user.uid}`).get()).data().active, true);
    assert.equal((await login(approvedEditor.email, password, user.uid)).status, 200);
    const mirrored = await eventually(async () => { const snapshot = await rtdb.ref(`accessByUid/${user.uid}`).get(); const value = snapshot.val(); assert.equal(value?.role, "editor"); assert.equal(value?.active, true); return value; });
    assert.equal((await db.doc(`adminAudit/editor-request-${user.uid}-approve`).get()).exists, true);
    // In the full suite revocation is verified by the following rejection/role
    // case. A focused activation rerun includes it here without another signup.
    if (only) {
      await callable("adminUpdateUserRole", { uid: user.uid, role: "visualizador" });
      await auth.updateUser(user.uid, { disabled: true }); await db.doc(`usersPublic/${user.uid}`).set({ active: false }, { merge: true });
      const replay = await callable("aprobarSolicitudEditor", { uid: user.uid }); assert.equal(replay.status, 200); assert.equal(replay.body.result.replay, true);
      assert.equal((await auth.getUser(user.uid)).disabled, true); assert.equal((await auth.getUser(user.uid)).customClaims.role, "visualizador"); assert.equal((await db.doc(`usersPublic/${user.uid}`).get()).data().active, false);
    }
    return { uid: user.uid, inactiveBeforeApproval: true, loginBeforeApproval: 400, loginAfterApproval: 200, claims: active.customClaims.role, profileActive: true, mirrorActive: mirrored.active, audit: true, administratorNotice: true, ...(only ? { completedApprovalReplayDoesNotRegrantRoleOrReactivate: true } : {}) };
  });
  await check("activation notification records simulated transport without claiming email delivery", ["RF-EDI-02", "RF-ADM-02", "CP-008"], async () => {
    assert.ok(approvedEditor);
    const record = await eventually(async () => { const result = (await db.doc(`notificationOutbox/editor-activation-${approvedEditor.uid}`).get()).data(); assert.equal(result?.status, "simulated"); return result; });
    assert.equal(record.kind, "editor-activated"); assert.equal(Object.hasOwn(record, "providerMessageId"), false);
    return { notificationKind: record.kind, transport: "simulated", realMailReceived: false };
  });
  await check("editor rejection remains inactive and role revocation rejects old session", ["RF-ADM-02", "RF-EDI-02", "CP-015"], async () => {
    rejectedEditor = await registerEditor(2);
    const reject = await callable("rechazarSolicitudEditor", { uid: rejectedEditor.uid, motivo: "El negocio ficticio requiere corregir sus datos de ensayo." }); assert.equal(reject.status, 200);
    assert.equal((await auth.getUser(rejectedEditor.uid)).disabled, true);
    const rejected = (await db.doc(`solicitudes_editores/${rejectedEditor.uid}`).get()).data(); assert.equal(rejected.estado, "rechazada"); assert.ok(rejected.motivo);
    assert.equal((await login(rejectedEditor.email, password, rejectedEditor.uid)).status, 400);
    assert.ok(approvedEditor);
    const revoke = await callable("adminUpdateUserRole", { uid: approvedEditor.uid, role: "visualizador" }); assert.equal(revoke.status, 200);
    assert.equal((await callable("editorListSubmissions", {}, approvedEditor.uid)).status, 403);
    const renewed = await login(approvedEditor.email, password, approvedEditor.uid); assert.equal(renewed.status, 200);
    assert.equal((await auth.getUser(approvedEditor.uid)).customClaims.role, "visualizador");
    const replay = await callable("aprobarSolicitudEditor", { uid: approvedEditor.uid }); assert.equal(replay.status, 200); assert.equal(replay.body.result.replay, true);
    assert.equal((await auth.getUser(approvedEditor.uid)).customClaims.role, "visualizador");
    await auth.updateUser(approvedEditor.uid, { disabled: true });
    await db.doc(`usersPublic/${approvedEditor.uid}`).set({ active: false }, { merge: true });
    const inactiveReplay = await callable("aprobarSolicitudEditor", { uid: approvedEditor.uid }); assert.equal(inactiveReplay.status, 200); assert.equal(inactiveReplay.body.result.replay, true);
    assert.equal((await auth.getUser(approvedEditor.uid)).disabled, true); assert.equal((await db.doc(`usersPublic/${approvedEditor.uid}`).get()).data().active, false);
    return { rejectedInactive: true, rejectionReasonStored: true, rejectedLogin: 400, oldEditorSessionDenied: 403, renewedRole: "visualizador", completedApprovalReplayDoesNotRegrantRoleOrReactivate: true };
  });
  await check("Expo and Web Push require consent and isolate visitor management", ["RF-TUR-07", "CP-007"], async () => {
    const guest = { provider: "expo", token: `ExpoPushToken[${prefix.replace(/-/g, "")}_guest]`, consent: true, installationId: `${prefix}-guest-install`, platform: "android", locale: "es" };
    assert.equal((await callable("registerPushToken", { ...guest, consent: false }, null)).status, 400);
    const first = await callable("registerPushToken", guest, null); assert.equal(first.status, 200); guestPush = first.body.result;
    const replay = await callable("registerPushToken", guest, null); assert.equal(replay.status, 200); assert.equal(replay.body.result.subscriptionId, guestPush.subscriptionId);
    const theft = await callable("registerPushToken", { ...guest, installationId: `${prefix}-attacker-install` }, null); assert.equal(theft.status, 403);
    assert.equal((await callable("unregisterPushToken", { subscriptionId: guestPush.subscriptionId, manageToken: "invalid-proof" }, null)).status, 403);
    const ecdh = crypto.createECDH("prime256v1"); const publicKey = ecdh.generateKeys();
    const web = await callable("registerPushToken", { provider: "webpush", subscription: { endpoint: `https://fcm.googleapis.com/fcm/send/${prefix}-web`, keys: { p256dh: publicKey.toString("base64url"), auth: crypto.randomBytes(16).toString("base64url") } }, consent: true, installationId: `${prefix}-web-install`, locale: "pt" }, null); assert.equal(web.status, 200); webPush = web.body.result;
    const editor = await callable("registerPushToken", { provider: "expo", token: `ExpoPushToken[${prefix.replace(/-/g, "")}_editor]`, consent: true, installationId: `${prefix}-editor-install`, platform: "ios", locale: "en" }, "test-editor"); assert.equal(editor.status, 200); editorPush = editor.body.result;
    for (const receipt of [guestPush, webPush, editorPush]) { const persisted = (await db.doc(`pushTokens/${receipt.subscriptionId}`).get()).data(); assert.equal(Object.hasOwn(persisted, "manageToken"), false); assert.ok(persisted.manageTokenHash); }
    return { consentRequired: true, repeatRegistrationStable: true, otherInstallationDenied: 403, invalidManagementDenied: 403, providers: ["expo", "webpush"], managementProofStoredOnlyHashed: true };
  });
  await check("push segmentation and campaign replay are simulated with zero real acceptances", ["RF-ADM-04", "CP-012"], async () => {
    assert.ok(guestPush && editorPush && webPush);
    const ids = { turistas: `${prefix}-tourists`, editores: `${prefix}-editors`, todos: `${prefix}-all` };
    for (const [segment, campaignId] of Object.entries(ids)) {
      const payload = { title: "Aviso ficticio", body: "Campaña local de verificación, sin recepción real.", data: { path: "/eventos" }, segment, campaignId };
      const result = await callable("adminSendPushNotification", payload); assert.equal(result.status, 200); assert.equal(result.body.result.status, "simulated"); assert.equal(result.body.result.accepted, 0); assert.equal(result.body.result.deliveryConfirmed, false);
      const deliveries = await db.collection(`pushCampaigns/${campaignId}/deliveries`).get(); const actual = new Set(deliveries.docs.map(entry => entry.id));
      assert.equal(actual.has(guestPush.subscriptionId), segment !== "editores"); assert.equal(actual.has(webPush.subscriptionId), segment !== "editores"); assert.equal(actual.has(editorPush.subscriptionId), segment !== "turistas");
      const replay = await callable("adminSendPushNotification", payload); assert.equal(replay.status, 200); assert.equal(replay.body.result.replay, true);
      assert.equal((await db.collection(`pushCampaigns/${campaignId}/deliveries`).get()).size, deliveries.size);
    }
    assert.equal((await callable("adminSendPushNotification", { title: "Ensayo", body: "Ensayo", segment: "todos", data: { path: "https://external.test" } })).status, 400);
    for (const receipt of [guestPush, webPush]) assert.equal((await callable("unregisterPushToken", { subscriptionId: receipt.subscriptionId, manageToken: receipt.manageToken }, null)).status, 200);
    assert.equal((await db.doc(`pushTokens/${guestPush.subscriptionId}`).get()).data().active, false);
    return { segments: ["turistas", "editores", "todos"], campaignReplay: true, externalDestinationRejected: 400, consentWithdrawal: true, providerAccepted: 0, realDeviceDelivery: false };
  });
  await check("contact origin payload CAPTCHA inbox and administrative privileges", ["RF-TUR-08"], async () => {
    assert.equal((await http("submitContactMessage", {}, "contact-invalid")).status, 400);
    assert.equal((await http("submitContactMessage", {}, "contact-origin", { origin: "https://untrusted.test" })).status, 403);
    const contact = { nombre: "Visitante ficticio", correo: "ensayo@promoweapp.test", mensaje: "Consulta de ensayo de los servicios compartidos, sin información personal real.", captchaToken: "emulator-only-pass" };
    const result = await http("submitContactMessage", contact, "contact-valid"); assert.equal(result.status, 200);
    const stored = await db.collection("mensajes_contacto").where("requestId", "==", `${prefix}-contact-valid`).get(); assert.equal(stored.size, 1); const id = stored.docs[0].id;
    assert.equal((await document("mensajes_contacto", id, "test-admin")).status, 200); assert.equal((await document("mensajes_contacto", id, "test-viewer")).status, 403);
    assert.equal((await document("mensajes_contacto", id, "test-admin", "PATCH", { leido: { booleanValue: true } })).status, 200);
    assert.equal((await callable("adminDeleteContactMessage", { id }, "test-editor")).status, 403);
    assert.equal((await callable("adminDeleteContactMessage", { id })).status, 200);
    return { invalidPayload: 400, blockedOrigin: 403, validSubmission: 200, inboxAdmin: 200, inboxVisitor: 403, markedRead: true, editorDeleteDenied: 403, adminDelete: 200, requestId: result.requestId };
  });
  await check("visits HTTP contract origin validation and persisted route", ["RF-TUR-08"], async () => {
    assert.equal((await http("countVisit", { path: 42 }, "visit-invalid")).status, 400);
    assert.equal((await http("countVisit", { path: "/" }, "visit-origin", { origin: "https://untrusted.test" })).status, 403);
    const result = await http("countVisit", { path: `/ensayo/${prefix}`, sessionId: `${prefix}-visit-session` }, "visit-valid"); assert.equal(result.status, 200);
    const metrics = await request(`${functionBase}/countVisit`); assert.equal(metrics.status, 200); assert.ok(Number.isFinite(metrics.body.totalPageViews));
    return { invalidPayload: 400, blockedOrigin: 403, validVisit: 200, metrics: 200, requestId: result.requestId };
  });
} finally {
  report.finishedAt = new Date().toISOString(); report.passed = report.checks.filter(check => check.passed).length; report.failed = report.checks.length - report.passed;
  const output = path.join(root, "docs/shared-flows/evidence/services-integration.json"); await fs.mkdir(path.dirname(output), { recursive: true });
  if (previousReport) await fs.writeFile(path.join(path.dirname(output), `services-initial-${previousReport.prefix}.json`), JSON.stringify(previousReport, null, 2));
  const runName = `services-run-${prefix}.json`; await fs.writeFile(path.join(path.dirname(output), runName), JSON.stringify(report, null, 2));
  const merged = previousReport ? { ...report, checks: [...new Map([...previousReport.checks, ...report.checks].map(check => [check.name, check])).values()], runs: [...(previousReport.runs || [`services-initial-${previousReport.prefix}.json`]), runName], correction: "The first run queried a nonexistent test-harness mirror path accessUsers instead of canonical accessByUid. A focused rerun below checks the real mirror and completed approval replay after explicit revocation. The initial failed run is retained." } : report;
  merged.passed = merged.checks.filter(check => check.passed).length; merged.failed = merged.checks.length - merged.passed;
  await fs.writeFile(output, JSON.stringify(merged, null, 2));
  // Test credentials stay local and outside all deliverables/version control.
  await fs.writeFile(path.join(root, "recovery/private/shared-service-accounts.json"), JSON.stringify({ projectId: emulatorProjectId, prefix, accounts: privateAccounts }, null, 2));
  await app.delete(); console.log(JSON.stringify({ passed: merged.passed, failed: merged.failed, report: "docs/shared-flows/evidence/services-integration.json" }));
  if (merged.failed) process.exitCode = 1;
}
