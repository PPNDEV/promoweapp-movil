const crypto = require("node:crypto");
const { HttpsError } = require("firebase-functions/v2/https");
const {
  contentRevision, contentTarget, getPath, setPath, conflictError, applyContentVersion,
} = require("./publicationHistory");
const { sanitizeItemData } = require("./adminSchema");

const SUBMISSION_STATES = new Set(["pendiente", "aprobado", "rechazado"]);
const digest = (value) => crypto.createHash("sha256").update(value).digest("hex");

function assertSubmissionId(value) {
  if (value != null && (typeof value !== "string" || !/^[a-zA-Z0-9_-]{16,64}$/.test(value))) {
    throw new HttpsError("invalid-argument", "Identificador de envío inválido.");
  }
  return value;
}

function assertSafeKey(value, name = "Identificador") {
  if (typeof value !== "string" || !value || value.length > 128 || /[.#$\[\]/\x00-\x1f\x7f]/.test(value)) {
    throw new HttpsError("invalid-argument", `${name} inválido.`);
  }
  return value;
}

function submissionKey(uid, submissionId) {
  return digest(`${uid}:${submissionId}`);
}

function requestFingerprint({ kind, nodeKey, id, payload }) {
  return contentRevision({ kind, nodeKey, requestedTargetId: id || null, data: payload });
}

function receiptResponse(record, replayed = false) {
  return {
    success: true, ok: true, durable: true, receiptVersion: 1, replayed,
    pending: record.estado === "pendiente", id: record.targetId, targetId: record.targetId,
    pendingId: record.pendingId, submissionId: record.submissionId,
    estado: record.estado, revision: record.revision ?? record.baseRevision ?? null,
    reason: record.reason || "", createdAt: record.createdAt, reviewedAt: record.reviewedAt || null,
    ...(record.versionId ? { versionId: record.versionId } : {}),
  };
}

function submissionEntry(record) {
  return {
    ...receiptResponse(record), id: record.pendingId,
    nodeKey: record.nodeKey, kind: record.kind, isEdit: record.isEdit === true,
    data: record.data, ownerUid: record.ownerUid,
    baseRevision: record.baseRevision ?? null, baseRevisionCaptured: record.baseRevisionCaptured === true,
    receiptRevision: record.receiptRevision || 1,
    ...(record.reviewedByUid ? { reviewedByUid: record.reviewedByUid } : {}),
  };
}

function findReceipt(root, pendingId) {
  const ownerUid = getPath(root, `contentSubmissionOwners/${pendingId}`);
  return ownerUid ? getPath(root, `contentSubmissions/${ownerUid}/${pendingId}`) : null;
}

function saveReceipt(root, record) {
  setPath(root, `contentSubmissions/${record.ownerUid}/${record.pendingId}`, record);
  setPath(root, `contentSubmissionOwners/${record.pendingId}`, record.ownerUid);
}

function auditEvent(root, record, actorUid, action, timestamp) {
  const eventId = `${record.pendingId}-${action === "content.submit" ? "submit" : "decision"}`;
  setPath(root, `editorialAuditEvents/${eventId}`, {
    actorUid, action, timestamp, pendingId: record.pendingId, submissionId: record.submissionId,
    targetId: record.targetId, nodeKey: record.nodeKey,
  });
}

// The callback may first receive an empty local cache. Returning that value on
// a failed precondition lets RTDB retry with server state; no effect escapes
// the transaction and no receipt is acknowledged before the committed read.
async function transact(database, update) {
  let failure;
  let outcome;
  const result = await database.ref().transaction((cachedRoot) => {
    const root = cachedRoot && typeof cachedRoot === "object" ? JSON.parse(JSON.stringify(cachedRoot)) : {};
    failure = null;
    outcome = null;
    try {
      outcome = update(root);
      return root;
    } catch (error) {
      failure = error;
      return cachedRoot || {};
    }
  }, undefined, false);
  if (failure) throw failure;
  if (!result.committed || !outcome) {
    throw new HttpsError("unavailable", "No se confirmó el recibo. Conserva el borrador y vuelve a intentarlo.", { reason: "receipt-unconfirmed" });
  }
  const record = findReceipt(result.snapshot.val() || {}, outcome.pendingId);
  if (!record || !SUBMISSION_STATES.has(record.estado)) {
    throw new HttpsError("unavailable", "El recibo todavía no está disponible. Conserva el borrador.", { reason: "receipt-unconfirmed" });
  }
  return { record, receipt: receiptResponse(record, outcome.replayed) };
}

async function submitEditorListing({ database, uid, kind, nodeKey, id, payload, submissionId, expectedRevision, hasExpectedRevision }) {
  assertSafeKey(uid, "Usuario");
  const correlationId = assertSubmissionId(submissionId) || crypto.randomUUID();
  const pendingId = submissionKey(uid, correlationId);
  const targetId = id || `listing-${pendingId.slice(0, 40)}`;
  const target = contentTarget({ kind, nodeKey, id: targetId });
  const fingerprint = requestFingerprint({ kind, nodeKey, id, payload });
  const createdAt = Date.now();

  return transact(database, (root) => {
    let existing = findReceipt(root, pendingId);
    const legacyPending = getPath(root, `contentPending/${pendingId}`);
    if (!existing && legacyPending) {
      if (legacyPending.ownerUid !== uid || legacyPending.nodeKey !== nodeKey || legacyPending.kind !== kind
        || legacyPending.targetId !== targetId || contentRevision(legacyPending.data) !== contentRevision(payload)) {
        throw new HttpsError("already-exists", "El identificador de envío ya pertenece a otra propuesta.", { reason: "submission-id-reused" });
      }
      existing = {
        ...legacyPending, pendingId, submissionId: correlationId,
        requestFingerprint: fingerprint, receiptRevision: legacyPending.estado === "pendiente" ? 1 : 2,
      };
      saveReceipt(root, existing);
      if (existing.estado !== "pendiente") setPath(root, `contentPending/${pendingId}`, null);
    }
    if (existing) {
      const matchingLegacy = !existing.requestFingerprint && existing.ownerUid === uid
        && existing.nodeKey === nodeKey && existing.kind === kind && existing.targetId === targetId
        && contentRevision(existing.data) === contentRevision(payload);
      if (matchingLegacy) {
        existing = { ...existing, submissionId: correlationId, requestFingerprint: fingerprint };
        saveReceipt(root, existing);
      }
      if (existing.ownerUid !== uid || existing.requestFingerprint !== fingerprint) {
        throw new HttpsError("already-exists", "Reutilizaste un identificador con contenido distinto. Crea un nuevo envío.", { reason: "submission-id-reused" });
      }
      return { pendingId, replayed: true };
    }
    const before = getPath(root, target.path);
    if (before && before.ownerUid !== uid) {
      throw new HttpsError("permission-denied", "Los editores solo pueden editar publicaciones propias.");
    }
    if (!hasExpectedRevision && before !== null) {
      throw new HttpsError("failed-precondition", "Carga la versión publicada antes de enviar una edición.", { reason: "revision-required" });
    }
    const baseRevision = contentRevision(before);
    if (baseRevision !== (expectedRevision ?? null)) throw conflictError(target, baseRevision);
    const record = {
      pendingId, submissionId: correlationId, kind, nodeKey, targetId,
      isEdit: before !== null, estado: "pendiente", data: payload,
      ownerUid: uid, baseRevision, baseRevisionCaptured: true, createdAt,
      requestFingerprint: fingerprint, receiptRevision: 1,
    };
    setPath(root, `contentPending/${pendingId}`, record);
    saveReceipt(root, record);
    auditEvent(root, record, uid, "content.submit", createdAt);
    return { pendingId, replayed: false };
  });
}

async function adoptLegacySubmissions({ database, uid, records }) {
  if (!records.length) return;
  let failure;
  await database.ref().transaction(cachedRoot => {
    const root = cachedRoot && typeof cachedRoot === "object" ? JSON.parse(JSON.stringify(cachedRoot)) : {};
    failure = null;
    try {
      for (const { pendingId } of records) {
        const pending = getPath(root, `contentPending/${pendingId}`);
        if (!pending || pending.ownerUid !== uid || findReceipt(root, pendingId)) continue;
        if (!SUBMISSION_STATES.has(pending.estado)) continue;
        const record = {
          ...pending, pendingId, kind: pending.kind || "listing",
          submissionId: pending.submissionId || `legacy-${digest(pendingId).slice(0, 48)}`,
          receiptRevision: pending.estado === "pendiente" ? 1 : 2,
        };
        saveReceipt(root, record);
        if (record.estado !== "pendiente") setPath(root, `contentPending/${pendingId}`, null);
      }
      return root;
    } catch (error) {
      failure = error;
      return cachedRoot || {};
    }
  }, undefined, false);
  if (failure) throw failure;
}

async function decideEditorSubmission({ database, pendingId, actor, decision, reason, expectedRevision, hasExpectedRevision }) {
  assertSafeKey(pendingId, "ID de publicación");
  if (!["approve", "reject"].includes(decision)) throw new HttpsError("invalid-argument", "Decisión inválida.");
  const cleanReason = typeof reason === "string" ? reason.trim() : "";
  if (decision === "reject" && (!cleanReason || cleanReason.length > 500)) {
    throw new HttpsError("invalid-argument", "Indica un motivo de rechazo de hasta 500 caracteres.");
  }
  const timestamp = Date.now();
  const versionId = `${timestamp.toString(36)}-${crypto.randomUUID()}`;
  return transact(database, (root) => {
    const durable = findReceipt(root, pendingId);
    const pending = getPath(root, `contentPending/${pendingId}`);
    const actual = durable || pending;
    if (!actual) throw new HttpsError("not-found", "La publicación pendiente no existe.");
    if (actual.estado !== "pendiente") {
      if (actual.estado !== (decision === "approve" ? "aprobado" : "rechazado")) {
        throw new HttpsError("failed-precondition", "La propuesta ya recibió otra decisión.", { reason: "submission-already-reviewed" });
      }
      if (!durable) {
        const legacy = { ...actual, pendingId, submissionId: actual.submissionId || `legacy-${pendingId}`.slice(0, 64), receiptRevision: 2 };
        saveReceipt(root, legacy);
        setPath(root, `contentPending/${pendingId}`, null);
      }
      return { pendingId, replayed: true };
    }
    if (!pending) throw new HttpsError("failed-precondition", "La cola no coincide con el recibo. Conserva la propuesta y solicita revisión técnica.");
    const { kind = "listing", nodeKey, targetId, ownerUid } = actual;
    assertSafeKey(ownerUid, "Propietario");
    if (kind !== "listing") throw new HttpsError("failed-precondition", "La propuesta no es una publicación individual.");
    const target = contentTarget({ kind, nodeKey, id: targetId });
    const before = getPath(root, target.path);
    const currentRevision = contentRevision(before);
    if (before && before.ownerUid !== ownerUid) {
      throw new HttpsError("permission-denied", "La publicación pública tiene otro propietario.");
    }
    let entry;
    if (decision === "approve") {
      if (actual.baseRevisionCaptured !== true && before !== null) {
        throw new HttpsError("failed-precondition", "Esta propuesta antigua necesita reenviarse sobre la versión publicada actual.", { reason: "legacy-rebase-required" });
      }
      if ((actual.baseRevision ?? null) !== currentRevision) throw conflictError(target, currentRevision, "pending-content-conflict");
      if (hasExpectedRevision && expectedRevision !== currentRevision) throw conflictError(target, currentRevision);
      const payload = sanitizeItemData(nodeKey, actual.data);
      entry = applyContentVersion(root, {
        target, expectedRevision: currentRevision, actor, action: "content.approve", versionId, createdAt: timestamp,
        transform: () => ({
          ...payload, id: targetId, ownerUid, createdAt: before?.createdAt || timestamp,
          updatedAt: timestamp, updatedByUid: actor.uid,
        }),
      });
    }
    const resolved = {
      ...actual, pendingId, submissionId: actual.submissionId || `legacy-${pendingId}`.slice(0, 64),
      estado: decision === "approve" ? "aprobado" : "rechazado", reason: decision === "reject" ? cleanReason : "",
      reviewedAt: timestamp, reviewedByUid: actor.uid, receiptRevision: (actual.receiptRevision || 1) + 1,
      ...(entry ? { revision: entry.revision, versionId: entry.versionId } : {}),
    };
    // Discard old half-approval flags: decision, public write, history and receipt
    // now commit together. A failure leaves the entire original state intact.
    delete resolved.moderationDecision;
    saveReceipt(root, resolved);
    setPath(root, `contentPending/${pendingId}`, null);
    auditEvent(root, resolved, actor.uid, decision === "approve" ? "content.approve" : "content.reject", timestamp);
    return { pendingId, replayed: false };
  });
}

module.exports = {
  SUBMISSION_STATES, assertSubmissionId, assertSafeKey, submissionKey, requestFingerprint,
  receiptResponse, submissionEntry, findReceipt, submitEditorListing, decideEditorSubmission, adoptLegacySubmissions,
};
