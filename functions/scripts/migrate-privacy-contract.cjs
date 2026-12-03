#!/usr/bin/env node

const fs = require("node:fs");

const args = new Map(
  process.argv.slice(2).map((argument) => {
    const [key, ...rest] = argument.split("=");
    return [key, rest.join("=") || true];
  }),
);

const apply = args.has("--apply");
const projectId = String(args.get("--project") || "promoweapp");
const databaseUrl = String(
  args.get("--database-url") || `https://${projectId}-default-rtdb.firebaseio.com`,
).replace(/\/$/, "");
const backupPath = args.get("--backup");
const confirmation = args.get("--confirm");
const accessToken = process.env.MIGRATION_ACCESS_TOKEN || "";
const SENSITIVE_RTDB_FIELDS = new Set(["ownerEmail", "updatedByEmail"]);

function isObject(value) {
  return value != null && typeof value === "object";
}

function collectSensitiveRtdbUpdates(root) {
  const updates = {};

  function visit(value, path) {
    if (!isObject(value)) return;
    for (const [key, entry] of Object.entries(value)) {
      const childPath = `${path}/${key}`;
      if (SENSITIVE_RTDB_FIELDS.has(key)) {
        updates[childPath] = null;
        continue;
      }
      visit(entry, childPath);
    }
  }

  visit(root?.content, "content");
  visit(root?.contentPending, "contentPending");
  return updates;
}

function assertApplyAuthorized() {
  if (!backupPath || typeof backupPath !== "string" || !fs.existsSync(backupPath)) {
    throw new Error("--apply exige --backup=<archivo existente>.");
  }
  JSON.parse(fs.readFileSync(backupPath, "utf8"));
  if (
    confirmation !== "APPLY_PRIVACY_MIGRATION" ||
    process.env.ALLOW_PRIVACY_MIGRATION !== "APPLY_PRIVACY_MIGRATION"
  ) {
    throw new Error(
      "--apply exige --confirm=APPLY_PRIVACY_MIGRATION y ALLOW_PRIVACY_MIGRATION con el mismo valor.",
    );
  }
  if (!accessToken) {
    throw new Error("--apply exige MIGRATION_ACCESS_TOKEN temporal.");
  }
}

async function authorizedFetch(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    throw new Error(`${url} respondió ${response.status} ${response.statusText}`);
  }
  return response;
}

async function loadRtdbRoot() {
  if (accessToken) {
    const response = await authorizedFetch(`${databaseUrl}/.json`);
    return (await response.json()) || {};
  }
  if (backupPath && typeof backupPath === "string" && fs.existsSync(backupPath)) {
    return JSON.parse(fs.readFileSync(backupPath, "utf8"));
  }
  throw new Error("El dry-run exige --backup o MIGRATION_ACCESS_TOKEN.");
}

async function findReviewDocumentsWithCedula() {
  if (!accessToken) return { checked: false, documentNames: [] };
  const endpoint =
    `https://firestore.googleapis.com/v1/projects/${projectId}` +
    "/databases/(default)/documents:runQuery";
  const response = await authorizedFetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      structuredQuery: { from: [{ collectionId: "resenas_turisticas" }] },
    }),
  });
  const rows = await response.json();
  return {
    checked: true,
    documentNames: rows
      .map((row) => row.document)
      .filter((document) => document?.fields?.cedula)
      .map((document) => document.name),
  };
}

async function applyRtdbUpdates(updates) {
  if (Object.keys(updates).length === 0) return;
  await authorizedFetch(`${databaseUrl}/.json`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
}

function buildCedulaDeleteWrite(documentName) {
  return {
    update: { name: documentName, fields: {} },
    updateMask: { fieldPaths: ["cedula"] },
  };
}

async function deleteCedulaFields(documentNames) {
  if (documentNames.length === 0) return;
  const endpoint =
    `https://firestore.googleapis.com/v1/projects/${projectId}` +
    "/databases/(default)/documents:commit";
  for (let index = 0; index < documentNames.length; index += 500) {
    const writes = documentNames
      .slice(index, index + 500)
      .map(buildCedulaDeleteWrite);
    await authorizedFetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ writes }),
    });
  }
}

async function main() {
  const root = await loadRtdbRoot();
  const rtdbUpdates = collectSensitiveRtdbUpdates(root);
  const firestore = await findReviewDocumentsWithCedula();

  console.log(JSON.stringify({
    mode: apply ? "apply" : "dry-run",
    databaseUrl,
    rtdbFieldsToDelete: Object.keys(rtdbUpdates).length,
    firestoreChecked: firestore.checked,
    reviewCedulaFieldsToDelete: firestore.documentNames.length,
  }, null, 2));

  if (!apply) {
    console.log("\nDry-run de privacidad finalizado. No se modificó Firebase.");
    return;
  }

  assertApplyAuthorized();
  await applyRtdbUpdates(rtdbUpdates);
  await deleteCedulaFields(firestore.documentNames);
  console.log(
    `\nMigración de privacidad aplicada: ${Object.keys(rtdbUpdates).length} campos RTDB y ` +
      `${firestore.documentNames.length} campos Firestore eliminados.`,
  );
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error?.message || error);
    process.exitCode = 1;
  });
}

module.exports = { buildCedulaDeleteWrite, collectSensitiveRtdbUpdates };
