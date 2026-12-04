const crypto = require("node:crypto");
const zlib = require("node:zlib");
const { HttpsError } = require("firebase-functions/v2/https");
const { NODE_FIELDS } = require("./adminSchema");

const SECTION_NODES = new Set([
  "actividades", "blog", "comoLlegar", "destinos", "gastronomia", "hospedajes",
  "floraFauna", "eventos", "cooperativas", "galeria", "heroSlides", "paquetes",
  "portada", "siteSettings",
]);
const MAX_TARGET_VERSIONS = 20;
const MAX_TOTAL_VERSIONS = 100;
const MAX_HISTORY_BYTES = 8 * 1024 * 1024;
const MAX_SNAPSHOT_BYTES = 1024 * 1024;

// RTDB drops null children and empty containers, and may return numeric-key maps
// as arrays. Hash that storage representation rather than JavaScript key order.
function normalizeStored(value) {
  if (value == null) return null;
  if (typeof value !== "object") return value;
  const entries = Object.entries(value).sort(([a], [b]) => a.localeCompare(b));
  const result = Object.create(null);
  for (const [key, child] of entries) {
    const normalized = normalizeStored(child);
    if (normalized !== null) result[key] = normalized;
  }
  return Object.keys(result).length ? result : null;
}

// Match DataSnapshot.val(): null/empty children do not exist in RTDB, and a
// dense map of non-negative integer keys is returned as an array. Keeping the
// same representation in snapshots avoids phantom changes from editor-created
// []/{} placeholders and keeps restored content equivalent to the saved data.
function storedSnapshot(value) {
  function represent(normalized) {
    if (normalized === null || typeof normalized !== "object") return normalized;
    const keys = Object.keys(normalized);
    if (keys.every((key) => /^(0|[1-9]\d*)$/.test(key))
        && keys.reduce((maximum, key) => Math.max(maximum, Number(key)), 0) < 2 * keys.length) {
      const array = [];
      for (const key of keys) array[Number(key)] = represent(normalized[key]);
      return array;
    }
    // The RTDB Admin SDK calls obj.hasOwnProperty while validating writes;
    // persistence needs ordinary objects, with safe own-property assignment.
    const result = {};
    for (const key of keys) {
      Object.defineProperty(result, key, {
        value: represent(normalized[key]), enumerable: true, writable: true, configurable: true,
      });
    }
    return result;
  }
  return represent(normalizeStored(value));
}

function contentRevision(value) {
  const normalized = normalizeStored(value);
  return normalized === null ? null : crypto.createHash("sha256")
    .update(JSON.stringify(normalized)).digest("hex");
}

function assertExpectedRevision(data) {
  if (!Object.prototype.hasOwnProperty.call(data || {}, "expectedRevision")
      || (data.expectedRevision !== null
        && (typeof data.expectedRevision !== "string" || !/^[a-f0-9]{64}$/.test(data.expectedRevision)))) {
    throw new HttpsError("invalid-argument", "Carga la versión actual del contenido antes de guardar.");
  }
  return data.expectedRevision;
}

function contentTarget(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpsError("invalid-argument", "Indica el destino del contenido.");
  }
  const { nodeKey, id } = input;
  const kind = input.kind || "section";
  if (typeof nodeKey !== "string" || !["section", "collection", "listing"].includes(kind)
      || !(kind === "section" ? SECTION_NODES.has(nodeKey) : Object.hasOwn(NODE_FIELDS, nodeKey))) {
    throw new HttpsError("invalid-argument", "Destino de contenido no permitido.");
  }
  if (kind === "section") {
    if (id != null && id !== "") throw new HttpsError("invalid-argument", "Una sección no admite ID de publicación.");
    return { kind, nodeKey, path: `content/${nodeKey}`, key: `section:${nodeKey}` };
  }
  if (typeof id !== "string" || !id || id.length > 120 || /[.#$\[\]/\x00-\x1f\x7f]/.test(id)) {
    throw new HttpsError("invalid-argument", "ID de contenido inválido.");
  }
  return {
    kind, nodeKey, id,
    path: kind === "listing" ? `content/listings/${nodeKey}/${id}` : `content/${nodeKey}/${id}`,
    key: `${kind}:${nodeKey}:${id}`,
  };
}

function publicTarget(target) {
  return { kind: target.kind, nodeKey: target.nodeKey, ...(target.id ? { id: target.id } : {}) };
}

function getPath(root, path) {
  return path.split("/").reduce((node, part) => node && Object.hasOwn(node, part) ? node[part] : null, root) ?? null;
}

function setPath(root, path, value) {
  const parts = path.split("/");
  const key = parts.pop();
  let node = root;
  for (const part of parts) {
    if (!Object.hasOwn(node, part) || !node[part] || typeof node[part] !== "object") {
      Object.defineProperty(node, part, { value: {}, enumerable: true, writable: true, configurable: true });
    }
    node = node[part];
  }
  if (value === null) delete node[key];
  else Object.defineProperty(node, key, { value, enumerable: true, writable: true, configurable: true });
}

function encodeSnapshot(value) {
  const serialized = JSON.stringify(storedSnapshot(value));
  if (Buffer.byteLength(serialized) > MAX_SNAPSHOT_BYTES) {
    throw new HttpsError("resource-exhausted", "La sección supera el tamaño admitido para el historial (1 MiB).");
  }
  return zlib.gzipSync(serialized).toString("base64");
}

function decodeSnapshot(encoded) {
  const decoded = JSON.parse(zlib.gunzipSync(Buffer.from(encoded, "base64"), {
    maxOutputLength: MAX_SNAPSHOT_BYTES,
  }).toString("utf8"));
  // Normalize versions created before storage-canonical snapshots were added.
  return JSON.parse(JSON.stringify(storedSnapshot(decoded)));
}

function versionMetadata(entry) {
  const { beforeSnapshot, afterSnapshot, targetKey, ...metadata } = entry;
  return {
    ...metadata, beforeRevision: entry.beforeRevision ?? null, revision: entry.revision ?? null,
    beforeExists: (entry.beforeRevision ?? null) !== null, afterExists: (entry.revision ?? null) !== null,
  };
}

function pruneHistory(history) {
  const entries = Object.values(history).sort((a, b) => (b.sequence || 0) - (a.sequence || 0) || b.createdAt - a.createdAt
    || b.versionId.localeCompare(a.versionId));
  const countByTarget = new Map();
  let retained = 0;
  let bytes = 2;
  for (const entry of entries) {
    const count = countByTarget.get(entry.targetKey) || 0;
    const size = Buffer.byteLength(JSON.stringify(entry))
      + Buffer.byteLength(JSON.stringify(entry.versionId)) + 2;
    if (count >= MAX_TARGET_VERSIONS || retained >= MAX_TOTAL_VERSIONS || bytes + size > MAX_HISTORY_BYTES) {
      delete history[entry.versionId];
      continue;
    }
    countByTarget.set(entry.targetKey, count + 1);
    retained += 1;
    bytes += size;
  }
}

function conflictError(target, currentRevision, reason = "content-conflict") {
  return new HttpsError("aborted", "Otra persona modificó este contenido. Revisa la versión actual antes de guardar.", {
    reason, currentRevision, ...publicTarget(target),
  });
}

/**
 * Public content and private snapshots share one RTDB root transaction. This is
 * deliberately scoped to this small editorial catalog: no cross-service lock,
 * lost history, or publication written after a failed CAS. Compressed history
 * has hard count/byte bounds so it cannot grow without limit.
 *
 * A callback may first see an empty local cache. Returning its unchanged value
 * on conflict lets RTDB verify it with the server and retry against the actual
 * state; throwing/aborting on that first cached value would reject valid edits.
 */
function applyContentVersion(root, { target, expectedRevision, actor, action, transform, amendRoot, restoredFrom, versionId, createdAt }) {
  const before = getPath(root, target.path);
  const beforeRevision = contentRevision(before);
  if (beforeRevision !== expectedRevision) throw conflictError(target, beforeRevision);
  const after = storedSnapshot(transform(before, root, createdAt));
  const entry = {
    versionId, ...publicTarget(target), targetKey: target.key,
    action, actorUid: actor.uid, actorName: actor.name || actor.uid, createdAt,
    sequence: (Number(root.contentHistorySequence) || 0) + 1,
    beforeRevision, revision: contentRevision(after),
    beforeExists: before !== null, afterExists: after !== null,
    beforeSnapshot: encodeSnapshot(before), afterSnapshot: encodeSnapshot(after),
    ...(restoredFrom ? { restoredFrom } : {}),
  };
  if (amendRoot) amendRoot(root, createdAt);
  setPath(root, target.path, after);
  root.contentHistory ||= {};
  root.contentHistory[versionId] = entry;
  root.contentHistorySequence = entry.sequence;
  pruneHistory(root.contentHistory);
  return entry;
}

async function commitContent({ database, target, expectedRevision, actor, action, transform, amendRoot, restoredFrom }) {
  const rootRef = database.ref();
  const versionId = `${Date.now().toString(36)}-${crypto.randomUUID()}`;
  const createdAt = Date.now();
  let failure;
  let committedVersion;
  const result = await rootRef.transaction((cachedRoot) => {
    const root = cachedRoot && typeof cachedRoot === "object"
      ? JSON.parse(JSON.stringify(cachedRoot)) : {};
    failure = null;
    committedVersion = null;
    try {
      committedVersion = applyContentVersion(root, {
        target, expectedRevision, actor, action, transform, amendRoot, restoredFrom, versionId, createdAt,
      });
      return root;
    } catch (error) {
      failure = error;
      return cachedRoot || {};
    }
  }, undefined, false);
  if (failure) throw failure;
  if (!result.committed || !committedVersion) throw new HttpsError("aborted", "No se pudo guardar el cambio. Vuelve a intentarlo.");
  const current = getPath(result.snapshot.val(), target.path);
  return { success: true, revision: contentRevision(current), versionId };
}

module.exports = {
  SECTION_NODES, MAX_TARGET_VERSIONS, MAX_TOTAL_VERSIONS, MAX_HISTORY_BYTES, MAX_SNAPSHOT_BYTES,
  normalizeStored, storedSnapshot, contentRevision, assertExpectedRevision, contentTarget, publicTarget,
  getPath, setPath, encodeSnapshot, decodeSnapshot, versionMetadata, pruneHistory,
  conflictError, commitContent, applyContentVersion,
};
