import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { configureLocalEmulators, emulatorUrl, emulatorPorts, emulatorProjectId } from "./local-emulators.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
configureLocalEmulators();
assert.equal(emulatorProjectId, "demo-promoweapp");
const require = createRequire(path.join(root, "functions/package.json"));
const admin = require("firebase-admin");
const app = admin.initializeApp({ projectId: emulatorProjectId, databaseURL: `https://${emulatorProjectId}-default-rtdb.firebaseio.com` }, "shared-editorial-verification");
const database = app.database();
const firestore = app.firestore();
const authService = app.auth();
const config = JSON.parse(await fs.readFile(path.join(root, "recovery/private/emulator-accounts.json"), "utf8"));
assert.equal(config.projectId, emulatorProjectId);
const suffix = Date.now().toString(36);
const prefix = `shared-editorial-${suffix}`;
const tokens = new Map();
const extraUsers = [];
const watchers = [];
const dataSets = [];
const sourceFiles = ["functions/src/index.js", "functions/src/admin.js", "functions/src/lib/editorialSubmissions.js", "functions/src/lib/publicationHistory.js", "functions/src/lib/editorialProjection.js", "functions/src/editorialProjection.js", "functions/src/lib/accessProjection.js", "functions/src/lib/adminAuth.js", "functions/src/lib/adminSchema.js", "functions/src/lib/rtdb.js", "database.rules.json", "firestore.rules", "storage.rules"];
async function sourceHashes() {
  return Object.fromEntries(await Promise.all(sourceFiles.map(async name => [name, crypto.createHash("sha256").update(await fs.readFile(path.join(root, name))).digest("hex")])));
}
const report = {
  projectId: emulatorProjectId, region: "us-central1", databaseNamespace: `${emulatorProjectId}-default-rtdb`,
  environment: "Firebase local emulators", startedAt: new Date().toISOString(), node: process.version,
  datasetPrefix: prefix, sourceHashes: await sourceHashes(),
  scope: "Real Firebase emulators and client-compatible HTTP payloads; SDK listeners for queue/projection, REST role enforcement. No installed Android/iOS UI or production writes.",
  runtimeConditions: "Already-running emulators; function workers may cold-start after a source reload. No intentional prewarming of adminUpsertContent.",
  thresholds: { inboxMs: 2000, publishedMs: 3000 }, checks: [], pendingDeviceAcceptance: ["Installed Android and iOS end-to-end UI", "Physical offline/reconnection and process termination", "Production deployed-version incident confirmation"],
};

function safeUrl(url) {
  const parsed = new URL(url);
  assert.equal(parsed.hostname, "127.0.0.1");
  assert.equal(parsed.protocol, "http:");
  assert.ok(Object.values(emulatorPorts).map(String).includes(parsed.port));
  return url;
}
async function localFetch(url, options = {}) {
  return fetch(safeUrl(url), { ...options, redirect: "error", signal: AbortSignal.timeout(30000) });
}
async function signIn(account, password) {
  const response = await localFetch(`${emulatorUrl("auth")}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: account.email, password, returnSecureToken: true }),
  });
  assert.equal(response.status, 200, "Fictitious emulator account login failed");
  tokens.set(account.uid, (await response.json()).idToken);
}
async function callable(name, data = {}, uid = "test-admin") {
  assert.match(name, /^[A-Za-z]+$/);
  const start = performance.now();
  const response = await localFetch(`${emulatorUrl("functions")}/${emulatorProjectId}/us-central1/${name}`, {
    method: "POST", headers: { "content-type": "application/json", ...(uid ? { authorization: `Bearer ${tokens.get(uid)}` } : {}) },
    body: JSON.stringify({ data }),
  });
  const body = await response.json();
  return { status: response.status, result: body.result, error: body.error?.status, reason: body.error?.details?.reason, elapsedMs: Math.round(performance.now() - start) };
}
function success(response) {
  assert.equal(response.status, 200, `Callable rejected: ${response.status} ${response.error || ""} ${response.reason || ""}`);
  return response.result;
}
function watchQueue(pendingId) {
  const samples = [];
  const reference = database.ref(`contentPending/${pendingId}`);
  const callback = snapshot => {
    const value = snapshot.val();
    if (value?.estado === "pendiente") samples.push({ at: Date.now(), pendingId: snapshot.key, createdAt: value.createdAt, image: !!value.data?.imagen });
  };
  reference.on("value", callback);
  watchers.push(() => reference.off("value", callback));
  return samples;
}
function watchOwner(pendingId, ownerUid = "test-editor") {
  const samples = [];
  const unsubscribe = firestore.doc(`editorSubmissions/${ownerUid}/submissions/${pendingId}`).onSnapshot(snapshot => {
    const value = snapshot.data();
    if (snapshot.exists) samples.push({ at: Date.now(), estado: value.estado, pendingId: snapshot.id, receiptRevision: value.receiptRevision });
  }, () => {});
  watchers.push(unsubscribe);
  return samples;
}
function watchPublic(targetId) {
  const samples = [];
  const reference = database.ref(`content/listings/hospedajes/${targetId}`);
  const callback = snapshot => {
    const value = snapshot.val();
    if (value) samples.push({ at: Date.now(), targetId: snapshot.key, updatedAt: value.updatedAt, image: !!value.imagen });
  };
  reference.on("value", callback);
  watchers.push(() => reference.off("value", callback));
  return samples;
}
async function until(predicate, timeoutMs = 8000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const value = await predicate();
    if (value) return value;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error("Timed out waiting for the emulator observer");
}
async function check(name, run) {
  const start = performance.now();
  try {
    const detail = await run();
    report.checks.push({ name, passed: true, elapsedMs: Math.round(performance.now() - start), ...detail });
    console.log(`PASS ${name}`);
  } catch (error) {
    report.checks.push({ name, passed: false, elapsedMs: Math.round(performance.now() - start), error: String(error.message).slice(0, 600) });
    console.log(`FAIL ${name}: ${String(error.message).slice(0, 160)}`);
  }
}
async function extraUser(role, active = true, verified = false) {
  const uid = `${prefix}-${extraUsers.length}`;
  const email = `${uid}@promoweapp.test`;
  const password = `${crypto.randomUUID()}Aa1!`;
  await authService.createUser({ uid, email, password, emailVerified: verified });
  await authService.setCustomUserClaims(uid, { role });
  await firestore.doc(`usersPublic/${uid}`).set({ uid, role, active, displayName: "Cuenta ficticia aislada" });
  await database.ref(`accessByUid/${uid}`).set({ active, role, emailVerified: verified, validAfter: 0 });
  extraUsers.push(uid);
  await signIn({ uid, email }, password);
  return uid;
}
async function upload(uid, label, owner = uid, changedBytes = false) {
  const objectPath = `cms/${owner}/hospedajes/${prefix}-${label}/detail`;
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=", "base64");
  if (changedBytes) png[png.length - 1] ^= 1;
  const response = await localFetch(`${emulatorUrl("storage")}/v0/b/${emulatorProjectId}.appspot.com/o?uploadType=media&name=${encodeURIComponent(objectPath)}`, {
    method: "POST", headers: { authorization: `Bearer ${tokens.get(uid)}`, "content-type": "image/png" }, body: png,
  });
  return { status: response.status, bytes: png.byteLength, objectPath,
    url: `${emulatorUrl("storage")}/v0/b/${emulatorProjectId}.appspot.com/o/${encodeURIComponent(objectPath)}?alt=media` };
}
function proposal(label, client, image) {
  const submissionId = `${prefix}-${label}`;
  const pendingId = crypto.createHash("sha256").update(`test-editor:${submissionId}`).digest("hex");
  const targetId = `${prefix}-${label}`;
  const value = {
    label, client, submissionId, pendingId, targetId, queueWeb: watchQueue(pendingId), queueMobile: watchQueue(pendingId), owner: watchOwner(pendingId),
    publicWeb: watchPublic(targetId), publicMobile: watchPublic(targetId),
    request: { kind: "listing", nodeKey: "hospedajes", id: targetId, submissionId,
      itemData: { nombre: `Alojamiento ficticio ${label}`, descripcion: "Ensayo aislado de contratos compartidos", ...(image ? { imagen: image.url } : {}) },
      ...(client === "web" ? { expectedRevision: null } : {}),
    },
  };
  dataSets.push(value);
  return value;
}
async function submit(value) {
  value.submittedAt = Date.now();
  const receipt = success(await callable("adminUpsertContent", value.request, "test-editor"));
  assert.equal(receipt.durable, true); assert.equal(receipt.receiptVersion, 1);
  assert.equal(receipt.pendingId, value.pendingId); assert.equal(receipt.submissionId, value.submissionId); assert.equal(receipt.targetId, value.targetId);
  await until(() => value.queueWeb.length && value.queueMobile.length && value.owner.some(item => item.estado === "pendiente"));
  const canonical = (await database.ref(`contentSubmissions/test-editor/${value.pendingId}`).get()).val();
  assert.equal(canonical.estado, "pendiente");
  const lookup = success(await callable("editorGetSubmission", { submissionId: value.submissionId }, "test-editor"));
  assert.equal(lookup.receipt.pendingId, value.pendingId);
  return receipt;
}
async function resolve(value, decision, client) {
  value.decisionAt = Date.now();
  const payload = { pendingId: value.pendingId, ...(decision === "reject" ? { reason: "Completa el horario de atención del ejemplo." } : client === "web" ? { expectedRevision: value.request.expectedRevision ?? null } : {}) };
  const receipt = success(await callable(decision === "approve" ? "aprobarPublicacion" : "rechazarPublicacion", payload));
  const estado = decision === "approve" ? "aprobado" : "rechazado";
  assert.equal(receipt.estado, estado);
  const sample = await until(() => value.owner.find(item => item.estado === estado));
  assert.equal((await database.ref(`contentPending/${value.pendingId}`).get()).exists(), false);
  const published = (await database.ref(`content/listings/hospedajes/${value.targetId}`).get()).val();
  if (decision === "approve") {
    assert.equal(published.id, value.targetId); assert.equal(published.imagen || "", value.request.itemData.imagen || "");
    await until(() => value.publicWeb.length && value.publicMobile.length);
    if (published.imagen) {
      const attachment = await localFetch(published.imagen);
      assert.equal(attachment.status, 200);
      assert.equal((await attachment.arrayBuffer()).byteLength, 68);
    }
  }
  else { assert.equal(published, null); assert.ok(receipt.reason); }
  return { receipt, ownerProjectionMs: sample.at - value.decisionAt,
    ...(decision === "approve" ? { webPublicationMs: value.publicWeb[0].at - value.decisionAt, mobilePublicationMs: value.publicMobile[0].at - value.decisionAt } : {}) };
}
async function rtdbRead(pathname, uid) {
  const query = new URLSearchParams({ ns: `${emulatorProjectId}-default-rtdb` });
  if (uid) query.set("auth", tokens.get(uid));
  return localFetch(`${emulatorUrl("database")}/${pathname}.json?${query}`);
}
async function firestoreRead(pathname, uid) {
  return localFetch(`${emulatorUrl("firestore")}/v1/projects/${emulatorProjectId}/databases/(default)/documents/${pathname}`, {
    headers: uid ? { authorization: `Bearer ${tokens.get(uid)}` } : {},
  });
}
async function initialInboxEvent() {
  const query = new URLSearchParams({ ns: `${emulatorProjectId}-default-rtdb`, auth: tokens.get("test-admin") });
  const started = performance.now();
  const response = await localFetch(`${emulatorUrl("database")}/contentPending.json?${query}`, { headers: { accept: "text/event-stream" } });
  assert.equal(response.status, 200);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  try {
    while (!text.includes("event: put") || !text.includes("data:")) {
      const next = await reader.read();
      if (next.done) throw new Error("Queue observer closed without an initial event");
      text += decoder.decode(next.value, { stream: true });
    }
    return Math.round(performance.now() - started);
  } finally { await reader.cancel(); }
}

try {
  report.setupStage = "local-auth-sign-in";
  for (const account of config.accounts) await signIn(account, config.password);
  report.setupStage = "sync-administrator-role";
  success(await callable("sincronizarMiRol"));
  report.setupStage = "owner-history-preflight";
  success(await callable("editorListSubmissions", { limit: 1 }, "test-editor"));
  report.setupStage = "isolated-extra-accounts";
  const other = await extraUser("editor");
  const inactive = await extraUser("editor", false);
  report.setupStage = "completed";
  let webPhoto;
  let mobilePhoto;
  await check("storage-authorized-photo-and-owner-isolation", async () => {
    webPhoto = await upload("test-editor", "web-photo");
    mobilePhoto = await upload("test-editor", "mobile-photo");
    assert.equal(webPhoto.status, 200); assert.equal(mobilePhoto.status, 200);
    assert.ok(webPhoto.bytes < 150 * 1024 && mobilePhoto.bytes < 500 * 1024);
    assert.equal((await upload(other, "foreign-owner", "test-editor")).status, 403);
    assert.equal((await upload(inactive, "inactive")).status, 403);
    return { successfulUploads: 2, bytesEach: webPhoto.bytes, foreignOwner: 403, inactive: 403 };
  });
  await check("editor-media-immutable-and-retry-safe", async () => {
    const original = await upload("test-editor", "immutable-photo");
    assert.equal(original.status, 200);
    assert.equal((await upload("test-editor", "immutable-photo")).status, 403, "Editor writes to an existing object are denied, including same-byte PUTs");
    assert.equal((await localFetch(original.url)).status, 200, "A retry reuses the existing public object instead of overwriting it");
    assert.equal((await upload("test-editor", "immutable-photo", "test-editor", true)).status, 403, "Editor must not replace already uploaded bytes");
    const objectUrl = `${emulatorUrl("storage")}/v0/b/${emulatorProjectId}.appspot.com/o/${encodeURIComponent(original.objectPath)}`;
    assert.equal((await localFetch(objectUrl, { method: "DELETE", headers: { authorization: `Bearer ${tokens.get("test-editor")}` } })).status, 403);
    assert.equal((await localFetch(objectUrl, { method: "DELETE", headers: { authorization: `Bearer ${tokens.get("test-admin")}` } })).status, 204);
    return { sameByteOverwrite: 403, existingObjectReuse: 200, changedBytes: 403, editorDelete: 403, administratorDelete: 204 };
  });
  for (const [label, client, decision, moderator, image] of [
    ["web-approved", "web", "approve", "mobile", webPhoto],
    ["mobile-rejected", "mobile", "reject", "web", null],
    ["web-rejected", "web", "reject", "mobile", null],
    ["mobile-approved", "mobile", "approve", "web", mobilePhoto],
  ]) {
    await check(`${label}-cross-client-contract`, async () => {
      const value = proposal(label, client, image);
      await submit(value);
      const replay = success(await callable("adminUpsertContent", value.request, "test-editor"));
      assert.equal(replay.replayed, true); assert.equal(replay.pendingId, value.pendingId);
      if (decision === "reject") assert.equal((await callable("rechazarPublicacion", { pendingId: value.pendingId, reason: "" })).status, 400);
      const result = await resolve(value, decision, moderator);
      const lostResponseReplay = success(await callable("adminUpsertContent", value.request, "test-editor"));
      assert.equal(lostResponseReplay.estado, result.receipt.estado);
      const webInboxMs = value.queueWeb[0].at - value.submittedAt;
      const mobileInboxMs = value.queueMobile[0].at - value.submittedAt;
      return { sourceClientContract: client, moderatorClientContract: moderator, pendingId: value.pendingId, targetId: value.targetId,
        withPhoto: !!image, webInboxMs, mobileInboxMs, ownerProjectionMs: result.ownerProjectionMs,
        ...(decision === "approve" ? { webPublicationMs: result.webPublicationMs, mobilePublicationMs: result.mobilePublicationMs } : {}),
        inboxTargetMet: webInboxMs <= 2000 && mobileInboxMs <= 2000,
        publicationTargetMet: decision !== "approve" || result.webPublicationMs <= 3000 && result.mobilePublicationMs <= 3000,
        estado: result.receipt.estado,
        onePendingBeforeDecision: true, sameReceiptAfterLostResponse: true };
    });
  }
  await check("concurrent-decisions-and-double-click", async () => {
    const value = proposal("decision-race", "web"); await submit(value);
    const responses = await Promise.all([
      callable("aprobarPublicacion", { pendingId: value.pendingId, expectedRevision: null }),
      callable("aprobarPublicacion", { pendingId: value.pendingId, expectedRevision: null }),
      callable("rechazarPublicacion", { pendingId: value.pendingId, reason: "Prueba de concurrencia" }),
    ]);
    const canonical = (await database.ref(`contentSubmissions/test-editor/${value.pendingId}`).get()).val();
    assert.ok(["aprobado", "rechazado"].includes(canonical.estado));
    const successful = responses.filter(response => response.status === 200);
    assert.ok(successful.length >= 1); assert.ok(responses.some(response => response.status === 400));
    assert.ok(successful.every(response => response.result.estado === canonical.estado));
    const history = Object.values((await database.ref("contentHistory").get()).val() || {}).filter(entry => entry.id === value.targetId);
    assert.equal(history.length, canonical.estado === "aprobado" ? 1 : 0);
    const events = Object.values((await database.ref("editorialAuditEvents").get()).val() || {}).filter(entry => entry.pendingId === value.pendingId && entry.action !== "content.submit");
    assert.equal(events.length, 1);
    return { statuses: responses.map(response => response.status), durableDecision: canonical.estado, publicHistoryEntries: history.length, decisionEvents: 1 };
  });
  await check("approved-edit-keeps-public-version-reject-and-resubmit", async () => {
    const original = dataSets.find(value => value.label === "web-approved"); assert.ok(original);
    const before = success(await callable("adminGetContentState", { kind: "listing", nodeKey: "hospedajes", id: original.targetId }, "test-editor"));
    const edit = proposal("approved-edit", "web", mobilePhoto);
    edit.targetId = original.targetId;
    edit.request.id = original.targetId;
    edit.request.expectedRevision = before.revision;
    edit.request.itemData.nombre = "Nombre editado ficticio";
    await submit(edit);
    assert.deepEqual((await database.ref(`content/listings/hospedajes/${original.targetId}`).get()).val(), before.data);
    success(await callable("rechazarPublicacion", { pendingId: edit.pendingId, reason: "Ajusta el texto de ejemplo." }));
    assert.deepEqual((await database.ref(`content/listings/hospedajes/${original.targetId}`).get()).val(), before.data);
    const resubmit = proposal("approved-edit-resend", "mobile", mobilePhoto);
    resubmit.targetId = original.targetId; resubmit.request.id = original.targetId;
    resubmit.request.itemData.nombre = "Texto de ejemplo corregido"; resubmit.request.expectedRevision = before.revision;
    await submit(resubmit);
    success(await callable("aprobarPublicacion", { pendingId: resubmit.pendingId }));
    const after = success(await callable("adminGetContentState", { kind: "listing", nodeKey: "hospedajes", id: original.targetId }, "test-editor"));
    assert.equal(after.data.id, original.targetId); assert.equal(after.data.nombre, "Texto de ejemplo corregido");
    assert.equal(after.data.imagen, mobilePhoto.url);
    return { targetId: original.targetId, preservedBeforeDecision: true, preservedAfterRejection: true, resubmissionApproved: true, stablePublicId: true };
  });
  await check("owner-role-and-state-permissions", async () => {
    const approved = dataSets.find(value => value.label === "web-approved");
    const protectedRequest = { ...approved.request, submissionId: `${prefix}-unauthorized` };
    for (const [uid, expected] of [[null, 401], ["test-viewer", 403], [inactive, 403]]) {
      assert.equal((await callable("adminUpsertContent", protectedRequest, uid)).status, expected);
      assert.equal((await callable("editorListSubmissions", {}, uid)).status, expected);
    }
    assert.equal((await callable("adminUpsertContent", protectedRequest, other)).status, 403);
    assert.equal((await callable("editorGetSubmission", { pendingId: approved.pendingId }, other)).status, 404);
    assert.equal((await callable("adminDeleteContent", { kind: "listing", nodeKey: "hospedajes", id: approved.targetId, expectedRevision: null }, "test-editor")).status, 403);
    const history = success(await callable("editorListSubmissions", { estado: "rechazado", limit: 20 }, "test-editor"));
    assert.ok(history.entries.length > 0 && history.entries.every(entry => entry.estado === "rechazado" && entry.ownerUid === "test-editor"));
    return { anonymous: 401, viewer: 403, inactive: 403, otherOwnerMutation: 403, otherOwnerReceipt: 404, editorPublicDeletion: 403, rejectionHistoryPrivate: true };
  });
  await check("rtdb-and-firestore-rules-with-real-id-tokens", async () => {
    const sample = dataSets.find(value => value.label === "web-approved");
    assert.equal((await rtdbRead("contentPending", "test-admin")).status, 200);
    for (const uid of [null, "test-editor", "test-viewer", inactive]) assert.equal((await rtdbRead("contentPending", uid)).status, 401);
    for (const uid of [null, "test-admin", "test-editor", other]) assert.equal((await rtdbRead(`contentSubmissions/test-editor/${sample.pendingId}`, uid)).status, 401);
    const ownerDocument = `editorSubmissions/test-editor/submissions/${sample.pendingId}`;
    assert.equal((await firestoreRead(ownerDocument, "test-editor")).status, 200);
    for (const uid of [null, other, "test-viewer", inactive]) assert.equal((await firestoreRead(ownerDocument, uid)).status, 403);
    const inactiveDocument = `editorSubmissions/${inactive}/submissions/rules-check`;
    await firestore.doc(inactiveDocument).set({ estado: "pendiente", createdAt: Date.now() });
    assert.equal((await firestoreRead(inactiveDocument, inactive)).status, 403);
    await firestore.doc(inactiveDocument).delete();
    return { queueVerifiedAdminOnly: true, canonicalReceiptsClientDenied: true, firestoreOwnerRead: 200, otherOwnerAndInactiveDenied: true };
  });
  await check("existing-inbox-initial-event-load", async () => {
    const [webInitialReadMs, mobileInitialReadMs] = await Promise.all([initialInboxEvent(), initialInboxEvent()]);
    report.inboxInitialLoad = { webInitialReadMs, mobileInitialReadMs, measurement: "Authenticated new REST/SSE subscription to the already populated shared queue, excluding submission callable invocation" };
    assert.ok(webInitialReadMs <= 2000 && mobileInitialReadMs <= 2000, "Initial queue load exceeded two seconds");
    return report.inboxInitialLoad;
  });
  await check("emulator-observer-latency-targets", async () => {
    const crossClient = report.checks.filter(check => check.name.endsWith("-cross-client-contract") && check.passed);
    const measurements = crossClient.map(check => ({
      sourceClientContract: check.sourceClientContract, webInboxMs: check.webInboxMs, mobileInboxMs: check.mobileInboxMs,
      ownerProjectionMs: check.ownerProjectionMs, webPublicationMs: check.webPublicationMs ?? null, mobilePublicationMs: check.mobilePublicationMs ?? null,
    }));
    // Keep the raw measurements in the report even when a latency target fails.
    report.latencyMeasurements = measurements;
    assert.equal(crossClient.length, 4);
    assert.ok(crossClient.every(check => check.inboxTargetMet && check.publicationTargetMet), "At least one local observer exceeded an ERS latency target; see latencyMeasurements");
    return { measuredFlows: 4, scope: "Local emulator observers only; device/network and cold-production acceptance remains pending" };
  });
} catch (error) {
  report.fatal = String(error.message).slice(0, 600);
  console.log(`FAIL setup: ${report.fatal}`);
} finally {
  for (const stop of watchers) stop();
  for (const uid of extraUsers) {
    await firestore.doc(`usersPublic/${uid}`).delete().catch(() => {});
    await database.ref(`accessByUid/${uid}`).remove().catch(() => {});
    await authService.deleteUser(uid).catch(() => {});
  }
  report.sourceHashesAtEnd = await sourceHashes();
  report.sourceChangedDuringRun = JSON.stringify(report.sourceHashes) !== JSON.stringify(report.sourceHashesAtEnd);
  report.completedAt = new Date().toISOString();
  report.passed = report.checks.filter(check => check.passed).length;
  report.failed = report.checks.filter(check => !check.passed).length + (report.fatal ? 1 : 0);
  report.fixturesRetained = "Only uniquely prefixed fictitious content, receipts and audit events remain for inspection; no shared content was reset.";
  const destination = path.join(root, "docs/shared-flows/evidence/editorial-integration.json");
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(destination, `${JSON.stringify(report, null, 2)}\n`);
  await app.delete();
  console.log(JSON.stringify({ passed: report.passed, failed: report.failed, sourceChangedDuringRun: report.sourceChangedDuringRun }));
  process.exitCode = report.failed ? 1 : 0;
}
