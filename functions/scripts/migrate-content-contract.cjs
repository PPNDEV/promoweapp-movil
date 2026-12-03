#!/usr/bin/env node

const fs = require("node:fs");
const crypto = require("node:crypto");
const admin = require("firebase-admin");

const args = new Map(
  process.argv.slice(2).map((argument) => {
    const [key, ...rest] = argument.split("=");
    return [key, rest.join("=") || true];
  }),
);
const apply = args.has("--apply");
const projectId = String(
  args.get("--project") || process.env.GCLOUD_PROJECT || "promoweapp",
);
const databaseUrl = String(
  args.get("--database-url") ||
    process.env.FIREBASE_DATABASE_URL ||
    `https://${projectId}-default-rtdb.firebaseio.com`,
).replace(/\/$/, "");
const backupPath = args.get("--backup");
const confirmation = args.get("--confirm");

const RECORD_MARKERS = new Set([
  "nombre",
  "titulo",
  "descripcion",
  "imagen",
  "thumbnail",
  "url",
  "bg",
  "lat",
  "lng",
]);
const IMAGE_FIELDS = new Set(["imagen", "thumbnail", "url", "bg", "heroImage"]);
const ISLAND_KEYS = [
  "jambeli",
  "costaRica",
  "costarica",
  "sanGregorio",
  "sangregorio",
  "santaClara",
];

function isObject(value) {
  return value != null && typeof value === "object" && !Array.isArray(value);
}

function isRecord(value) {
  return isObject(value) && Object.keys(value).some((key) => RECORD_MARKERS.has(key));
}

function isFirebaseStorageUrl(value) {
  if (typeof value !== "string" || !value.trim()) return true;
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "firebasestorage.googleapis.com" ||
        parsed.hostname === "storage.googleapis.com" ||
        parsed.hostname.endsWith(".firebasestorage.app"))
    );
  } catch {
    return false;
  }
}

function slug(value) {
  return String(value || "registro")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || "registro";
}

function stableId(record, path) {
  const digest = crypto.createHash("sha1").update(path).digest("hex").slice(0, 10);
  return `${slug(record.nombre || record.titulo)}-${digest}`;
}

function collectionRecords(value, path) {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      isRecord(item) ? [{ path: `${path}/${index}`, item }] : [],
    );
  }
  if (!isObject(value)) return [];
  return Object.entries(value).flatMap(([key, item]) =>
    isRecord(item) ? [{ path: `${path}/${key}`, item }] : [],
  );
}

function recordOrCollection(value, path) {
  return isRecord(value) ? [{ path, item: value }] : collectionRecords(value, path);
}

function islandRecords(value, path) {
  if (!isObject(value)) return [];
  return ISLAND_KEYS.flatMap((key) =>
    recordOrCollection(value[key], `${path}/${key}`),
  );
}

function nestedCollectionRecords(value, path) {
  if (!isObject(value)) return collectionRecords(value, path);
  return Object.entries(value).flatMap(([key, child]) =>
    recordOrCollection(child, `${path}/${key}`),
  );
}

/**
 * Enumera exclusivamente las rutas que los adaptadores públicos reconocen.
 * No recorre el árbol: metadatos de sección, traducciones, tarifas y textos
 * editoriales nunca reciben campos de una publicación.
 */
function collectPublishableRecords(content) {
  const source = isObject(content) ? content : {};
  const records = [
    ...collectionRecords(source.heroSlides, "content/heroSlides"),
    ...collectionRecords(source.portada?.listado, "content/portada/listado"),
    ...collectionRecords(source.actividades?.listado, "content/actividades/listado"),
    ...islandRecords(source.gastronomia, "content/gastronomia"),
    ...islandRecords(source.hospedajes, "content/hospedajes"),
    ...islandRecords(source.cooperativas, "content/cooperativas"),
    ...islandRecords(source.transporte, "content/transporte"),
    ...collectionRecords(
      source.transporte?.listado,
      "content/transporte/listado",
    ),
    ...collectionRecords(
      source.eventos?.manifestaciones || source.eventos?.listado,
      source.eventos?.manifestaciones
        ? "content/eventos/manifestaciones"
        : "content/eventos/listado",
    ),
    ...nestedCollectionRecords(source.eventos?.patrimonio, "content/eventos/patrimonio"),
    ...collectionRecords(source.floraFauna?.flora?.especies, "content/floraFauna/flora/especies"),
    ...collectionRecords(source.floraFauna?.fauna?.especies, "content/floraFauna/fauna/especies"),
    ...islandRecords(source.comoLlegar, "content/comoLlegar"),
    ...collectionRecords(
      source.comoLlegar?.rutas || source.comoLlegar?.listado,
      source.comoLlegar?.rutas
        ? "content/comoLlegar/rutas"
        : "content/comoLlegar/listado",
    ),
    ...collectionRecords(source.comoLlegar?.consejos, "content/comoLlegar/consejos"),
    ...collectionRecords(
      source.paquetes?.operadoras || source.paquetes?.paquetes || source.paquetes?.listado,
      source.paquetes?.operadoras
        ? "content/paquetes/operadoras"
        : source.paquetes?.paquetes
          ? "content/paquetes/paquetes"
          : "content/paquetes/listado",
    ),
  ];

  for (const nodeKey of ["destinos", "blog", "galeria"]) {
    const node = source[nodeKey];
    records.push(
      ...collectionRecords(node?.listado || node, `content/${nodeKey}${node?.listado ? "/listado" : ""}`),
    );
  }

  if (isObject(source.listings)) {
    for (const [nodeKey, listings] of Object.entries(source.listings)) {
      records.push(...collectionRecords(listings, `content/listings/${nodeKey}`));
    }
  }

  const seen = new Set();
  return records.filter(({ path }) => {
    if (seen.has(path)) return false;
    seen.add(path);
    return true;
  });
}

function inspectContent(content) {
  const report = {
    records: 0,
    missingIds: [],
    missingActive: [],
    externalImages: [],
    incompatibleFields: [],
    proposedUpdates: {},
  };

  for (const { path, item } of collectPublishableRecords(content)) {
    report.records += 1;
    if (!String(item.id || "").trim()) {
      const id = stableId(item, path);
      report.missingIds.push({ path, proposedId: id });
      report.proposedUpdates[`${path}/id`] = id;
    }
    if (!("active" in item) && !("activo" in item)) {
      report.missingActive.push(path);
      report.proposedUpdates[`${path}/active`] = true;
    }
    if ("active" in item && typeof item.active !== "boolean") {
      report.incompatibleFields.push({ path: `${path}/active`, reason: "not-boolean" });
    }
    if ("activo" in item && typeof item.activo !== "boolean") {
      report.incompatibleFields.push({ path: `${path}/activo`, reason: "not-boolean" });
    }
    for (const coordinate of ["lat", "lng"]) {
      if (coordinate in item && !Number.isFinite(Number(item[coordinate]))) {
        report.incompatibleFields.push({
          path: `${path}/${coordinate}`,
          reason: "not-numeric",
        });
      }
    }
    for (const field of IMAGE_FIELDS) {
      if (item[field] && !isFirebaseStorageUrl(item[field])) {
        report.externalImages.push({ path: `${path}/${field}`, url: item[field] });
      }
    }
  }
  return report;
}

async function loadPublicContent() {
  const response = await fetch(`${databaseUrl}/content.json`);
  if (!response.ok) {
    throw new Error(`RTDB respondió ${response.status} ${response.statusText}`);
  }
  return (await response.json()) || {};
}

function assertApplyAuthorized() {
  if (!backupPath || typeof backupPath !== "string" || !fs.existsSync(backupPath)) {
    throw new Error("--apply exige --backup=<archivo existente>.");
  }
  JSON.parse(fs.readFileSync(backupPath, "utf8"));
  if (
    confirmation !== "APPLY_CONTENT_MIGRATION" ||
    process.env.ALLOW_CONTENT_MIGRATION !== "APPLY_CONTENT_MIGRATION"
  ) {
    throw new Error(
      "--apply exige --confirm=APPLY_CONTENT_MIGRATION y la variable ALLOW_CONTENT_MIGRATION con el mismo valor.",
    );
  }
}

async function applyUpdates(updates) {
  assertApplyAuthorized();
  const accessToken = process.env.MIGRATION_ACCESS_TOKEN;
  if (accessToken) {
    const response = await fetch(`${databaseUrl}/.json`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    });
    if (!response.ok) {
      throw new Error(`RTDB rechazó la migración: ${response.status} ${response.statusText}`);
    }
    return;
  }
  if (admin.apps.length === 0) {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      databaseURL: databaseUrl,
      projectId,
    });
  }
  await admin.database().ref().update(updates);
}

async function main() {
  const content = await loadPublicContent();
  const report = inspectContent(content);
  const updateCount = Object.keys(report.proposedUpdates).length;

  console.log(JSON.stringify({
    mode: apply ? "apply" : "dry-run",
    databaseUrl,
    records: report.records,
    missingIds: report.missingIds,
    missingActive: report.missingActive,
    externalImages: report.externalImages,
    incompatibleFields: report.incompatibleFields,
    proposedUpdateCount: updateCount,
  }, null, 2));

  if (!apply) {
    console.log("\nDry-run finalizado. No se modificó Firebase.");
    return;
  }
  if (updateCount === 0) {
    console.log("\nNo hay cambios compatibles para aplicar.");
    return;
  }

  await applyUpdates(report.proposedUpdates);
  console.log(`\nMigración aplicada: ${updateCount} campos actualizados.`);
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error?.message || error);
    process.exitCode = 1;
  });
}

module.exports = {
  collectPublishableRecords,
  inspectContent,
  isFirebaseStorageUrl,
  stableId,
};
