import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { configureLocalEmulators } from "./local-emulators.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const option = key => args.find(value => value.startsWith(`--${key}=`))?.slice(key.length + 3);
const projectId = option("project") || "demo-promoweapp";
if (!["demo-promoweapp", "promoweapp"].includes(projectId)) throw new Error("Proyecto no permitido.");
const apply = args.includes("--apply");
if (projectId === "demo-promoweapp") configureLocalEmulators();
else if (process.env.FIREBASE_DATABASE_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  throw new Error("No mezcles un proyecto real con hosts de emulador.");
}
if (apply && projectId !== "demo-promoweapp" && option("confirm-project") !== projectId) {
  throw new Error("La aplicación real exige --confirm-project=promoweapp y una autorización de despliegue independiente.");
}
const require = createRequire(path.join(root, "functions/package.json"));
const admin = require("firebase-admin");
admin.initializeApp({ projectId, databaseURL: `https://${projectId}-default-rtdb.firebaseio.com` });
const { refreshUserAccess } = require("../functions/src/lib/accessProjection.js");
const { projectEditorSubmission } = require("../functions/src/lib/editorialProjection.js");
const report = { projectId, apply, startedAt: new Date().toISOString(), profiles: 0, submissions: 0, updatedAccess: 0, projectedSubmissions: 0, failures: [] };
try {
  const profiles = await admin.firestore().collection("usersPublic").get();
  report.profiles = profiles.size;
  for (const profile of profiles.docs) {
    if (!apply) continue;
    try { await refreshUserAccess(profile.id); report.updatedAccess++; }
    catch { report.failures.push({ kind: "profile", id: profile.id, code: "access-projection-failed" }); }
  }
  const snapshot = await admin.database().ref("contentSubmissions").get();
  for (const ownerRecords of Object.values(snapshot.val() || {})) {
    for (const record of Object.values(ownerRecords || {})) {
      report.submissions++;
      if (!apply) continue;
      try { await projectEditorSubmission({ db: admin.firestore(), record }); report.projectedSubmissions++; }
      catch { report.failures.push({ kind: "submission", id: record.pendingId || "invalid", code: "submission-projection-failed" }); }
    }
  }
  report.finishedAt = new Date().toISOString();
  if (option("report")) await fs.writeFile(path.resolve(option("report")), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  if (report.failures.length) process.exitCode = 1;
} finally { await admin.app().delete(); }
