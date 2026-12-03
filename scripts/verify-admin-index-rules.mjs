import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { configureLocalEmulators, emulatorProjectId, emulatorUrl } from "./local-emulators.mjs";

configureLocalEmulators();
assert.equal(emulatorProjectId, "demo-promoweapp");
const require = createRequire(path.resolve("functions/package.json"));
const admin = require("firebase-admin");
const app = admin.initializeApp({ projectId: emulatorProjectId }, `admin-index-rules-${Date.now()}`);
const config = JSON.parse(await fs.readFile("recovery/private/emulator-accounts.json", "utf8"));
assert.equal(config.projectId, emulatorProjectId);
const cleanup = [];
const report = { projectId: emulatorProjectId, environment: "Local Firebase emulators only", startedAt: new Date().toISOString(), readStatuses: {}, clientWriteStatuses: {} };
try {
  const sample = (await app.firestore().collection("adminSubmissionIndex").limit(1).get()).docs[0];
  assert.ok(sample, "Create or backfill a fictitious submission before checking its private index");
  for (const uid of ["test-admin", "test-editor", "test-viewer", null]) {
    let token;
    if (uid) {
      const account = config.accounts.find(value => value.uid === uid);
      const login = await fetch(`${emulatorUrl("auth")}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: account.email, password: config.password, returnSecureToken: true }), redirect: "error", signal: AbortSignal.timeout(10000) });
      assert.equal(login.status, 200, "Fictitious emulator login failed"); token = (await login.json()).idToken;
    }
    const headers = token ? { authorization: `Bearer ${token}` } : {};
    const base = `${emulatorUrl("firestore")}/v1/projects/${emulatorProjectId}/databases/(default)/documents/adminSubmissionIndex/`;
    const result = await fetch(`${base}${sample.id}`, { headers, redirect: "error", signal: AbortSignal.timeout(10000) });
    report.readStatuses[uid || "anonymous"] = result.status;
    assert.equal(result.status, uid === "test-admin" ? 200 : 403);
    const trialId = `__rules_ficticio_${Date.now()}_${uid || "anonymous"}`;
    cleanup.push(trialId);
    const denied = await fetch(`${base}${trialId}`, { method: "PATCH", headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify({ fields: { estado: { stringValue: "pendiente" } } }), redirect: "error", signal: AbortSignal.timeout(10000) });
    report.clientWriteStatuses[uid || "anonymous"] = denied.status;
    assert.equal(denied.status, 403);
  }
  report.passed = true;
} catch (error) { report.passed = false; report.error = String(error.message).slice(0, 300); process.exitCode = 1; }
finally {
  for (const id of cleanup) await app.firestore().doc(`adminSubmissionIndex/${id}`).delete().catch(() => {});
  report.completedAt = new Date().toISOString();
  await fs.writeFile("docs/shared-flows/evidence/admin-index-rules.json", `${JSON.stringify(report, null, 2)}\n`);
  await app.delete(); console.log(JSON.stringify(report));
}
