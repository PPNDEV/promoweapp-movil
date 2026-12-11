const { onCall, HttpsError } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const { FieldValue, Timestamp } = require("firebase-admin/firestore");
const { getRtdb } = require("./lib/rtdb");
const { logAdminAction } = require("./lib/audit");
const { assertDocumentId, assertRole, assertNewUserCredentials } = require("./lib/adminValidation");
const { getAllowedOrigins } = require("./lib/httpUtils");
const { updateUserAccessProfile } = require("./lib/adminAccounts");
const { refreshUserAccess } = require("./lib/accessProjection");
const {
  SUBMISSION_STATES, assertSubmissionId, assertSafeKey, submissionKey,
  submissionEntry, receiptResponse, submitEditorListing, decideEditorSubmission, adoptLegacySubmissions,
} = require("./lib/editorialSubmissions");
const { projectEditorSubmission } = require("./lib/editorialProjection");
const { moderateReview } = require("./lib/reviewModeration");
const { deleteSurveyRecord } = require("./lib/surveyDeletion");
const {
  SECTION_NODES, MAX_TARGET_VERSIONS, contentRevision, assertExpectedRevision,
  contentTarget, publicTarget, decodeSnapshot, versionMetadata, commitContent,
  conflictError, getPath, setPath,
} = require("./lib/publicationHistory");
const {
  sanitizeItemData,
  isFirebaseStorageUrl,
  sanitizeGoogleMapsUrl,
  sanitizeLodgingPrice,
  NODE_FIELDS,
} = require("./lib/adminSchema");
const {
  ROLE_ADMIN,
  ROLE_EDITOR,
  ROLE_VIEWER,
  normalizeRole,
  verifyRole,
} = require("./lib/adminAuth");

const db = admin.firestore();
const allowedOrigins = getAllowedOrigins();
const CONTENT_NODES = new Set(Object.keys(NODE_FIELDS));
const CONTENT_KINDS = new Set(["collection", "listing"]);

function normalizeContentKind(kind, role) {
  if (kind == null || kind === "") {
    return role === ROLE_EDITOR ? "listing" : "collection";
  }
  if (!CONTENT_KINDS.has(kind)) {
    throw new HttpsError(
      "invalid-argument",
      "El tipo de contenido debe ser collection o listing.",
    );
  }
  return kind;
}

function assertValidContentId(id) {
  if (id == null || id === "") return;
  if (typeof id !== "string" || /[.#$\[\]/\x00-\x1f\x7f]/.test(id) || id.length > 120) {
    throw new HttpsError("invalid-argument", "ID de contenido inválido.");
  }
}

function getContentNodePath(kind, nodeKey) {
  return kind === "listing"
    ? `content/listings/${nodeKey}`
    : `content/${nodeKey}`;
}

function getRequesterEmail(request) {
  return String(request.auth?.token?.email || "")
    .trim()
    .toLowerCase();
}

function assertEditorOwnsExistingContent(role, uid, snapshot, action) {
  if (role !== ROLE_EDITOR || !snapshot.exists()) {
    return;
  }

  const existing = snapshot.val() || {};
  if (existing.ownerUid !== uid) {
    throw new HttpsError(
      "permission-denied",
      `Los editores solo pueden ${action} contenido creado por su propio usuario.`,
    );
  }
}

function applyOwnershipMetadata(payload, snapshot, request, timestamp = Date.now()) {
  const existing = snapshot.exists() ? snapshot.val() || {} : null;
  const uid = request.auth?.uid;

  payload.updatedAt = timestamp;
  payload.updatedByUid = uid;

  if (existing) {
    payload.createdAt = existing.createdAt || timestamp;
    payload.ownerUid = existing.ownerUid || uid;
    return payload;
  }

  payload.createdAt = timestamp;
  payload.ownerUid = uid;
  return payload;
}

async function requesterActor(request) {
  const profile = await db.collection("usersPublic").doc(request.auth.uid).get();
  return { uid: request.auth.uid, name: String(profile.data()?.displayName || request.auth.uid).slice(0, 120) };
}

function valueSnapshot(value) {
  return { exists: () => value !== null, val: () => value };
}

/**
 * RF-EDI-03/04: las publicaciones de un editor no se publican directamente.
 * Se guardan en `contentPending` con estado "pendiente" hasta que el admin las
 * apruebe. Al editar una publicación aprobada, la original permanece pública.
 */
async function projectReceipt(record) {
  try {
    await projectEditorSubmission({ db, record });
  } catch {
    // The RTDB receipt remains durable; the retryable trigger and owner read
    // repair this view without making a client discard a recoverable draft.
    logger.warn("editorial.projection.pending", { code: "EDITORIAL_PROJECTION_RETRY", correlationId: record.pendingId });
  }
}

async function submitEditorPendingContent(input) {
  const result = await submitEditorListing({
    ...input, database: getRtdb(admin), uid: input.request.auth.uid,
    submissionId: input.request.data?.submissionId,
    hasExpectedRevision: Object.hasOwn(input.request.data || {}, "expectedRevision"),
  });
  await projectReceipt(result.record);
  return result.receipt;
}

exports.adminUpsertContent = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    const role = await verifyRole(db, request.auth?.uid, [
      ROLE_ADMIN,
      ROLE_EDITOR,
    ], request.auth?.token);
    const { nodeKey, itemData, id, submissionId } = request.data || {};
    assertSubmissionId(submissionId);
    if (!nodeKey || !itemData) {
      throw new HttpsError("invalid-argument", "Faltan parámetros requeridos.");
    }

    if (!CONTENT_NODES.has(nodeKey)) {
      throw new HttpsError(
        "invalid-argument",
        "Nodo de contenido no permitido.",
      );
    }

    assertValidContentId(id);
    const kind = normalizeContentKind(request.data?.kind, role);
    if (role === ROLE_EDITOR && kind !== "listing") {
      throw new HttpsError(
        "permission-denied",
        "Los editores solo pueden enviar publicaciones individuales.",
      );
    }
    const payload = sanitizeItemData(nodeKey, itemData);
    const expectedRevision = role === ROLE_EDITOR && !Object.hasOwn(request.data || {}, "expectedRevision")
      ? null : assertExpectedRevision(request.data);

    if (role === ROLE_EDITOR) {
      return submitEditorPendingContent({
        request,
        kind,
        nodeKey,
        id,
        payload,
        expectedRevision,
      });
    }

    const nodeRef = getRtdb(admin).ref(getContentNodePath(kind, nodeKey));
    const targetId = id || nodeRef.push().key;

    const result = await commitContent({
      database: getRtdb(admin), target: contentTarget({ kind, nodeKey, id: targetId }),
      expectedRevision, actor: await requesterActor(request), action: "content.upsert",
      transform: (before, root, timestamp) => {
        const next = { ...payload, id: targetId };
        return applyOwnershipMetadata(next, valueSnapshot(before), request, timestamp);
      },
    });
    await logAdminAction(
      { db, FieldValue, logger },
      request.auth?.uid,
      "content.upsert",
      {
        kind,
        nodeKey,
        id: targetId,
      },
    );
    return { ...result, id: targetId };
  },
);

// ---------------------------------------------------------------------------
// Edición de SECCIONES editoriales completas (contenido anidado).
// Algunos nodos no son listas planas de tarjetas sino objetos por secciones
// (p. ej. gastronomia = { jambeli: [...], sanGregorio: [...] }). Esta función
// guarda el nodo completo de una sola vez. Solo administradores.
// ---------------------------------------------------------------------------
const MAX_SECTION_DEPTH = 8;
const MAX_ARRAY_ITEMS = 500;
const MAX_OBJECT_KEYS = 200;
const MAX_STRING_LENGTH = 6000;

function sanitizeRichString(value) {
  return String(value == null ? "" : value)
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_STRING_LENGTH);
}

function previousArrayEntry(entry, index, previous) {
  if (!previous || typeof previous !== "object") return null;
  const entries = Object.entries(previous);
  if (entry && typeof entry === "object" && !Array.isArray(entry) && entry.id != null) {
    const matches = entries.filter(([key, old]) => old && typeof old === "object"
      && (old.id === entry.id || (!Array.isArray(previous) && !/^(0|[1-9]\d*)$/.test(key)
        && old.id == null && key === entry.id)));
    if (matches.length !== 1) return null;
    const [key, old] = matches[0];
    return old.id == null && key === entry.id ? { ...old, id: entry.id } : old;
  }
  const old = Object.hasOwn(previous, index) ? previous[index] : null;
  // Positional rows without IDs have no stable identity. Permit only an
  // unchanged subtree, rather than transferring a legacy URL to another row.
  return contentRevision(entry) === contentRevision(old) ? old : null;
}

function sanitizeSectionValue(value, depth = 0, fieldName = "", previous = null, lodgingDetails = false) {
  if (depth > MAX_SECTION_DEPTH) {
    return null;
  }

  if (lodgingDetails && fieldName === "precio") return sanitizeLodgingPrice(value, previous);
  if (lodgingDetails && fieldName === "mapsUrl") return sanitizeGoogleMapsUrl(value, previous) || null;

  if (typeof value === "string") {
    const sanitized = sanitizeRichString(value);
    if (!sanitized) return null;
    if (
      sanitized &&
      [
        "imagen",
        "image",
        "imageUrl",
        "thumbnail",
        "url",
        "url_archivo",
        "bg",
        "heroImage",
        "galeria",
        "gallery",
      ].includes(fieldName) &&
      !isFirebaseStorageUrl(sanitized) &&
      sanitized !== previous
    ) {
      throw new HttpsError(
        "invalid-argument",
        `El campo ${fieldName} debe usar una imagen de Firebase Storage.`,
      );
    }
    return sanitized;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "boolean") {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .slice(0, MAX_ARRAY_ITEMS)
      .map((entry, index) => sanitizeSectionValue(entry, depth + 1, fieldName,
        previousArrayEntry(entry, index, previous), lodgingDetails))
      .filter((entry) => entry !== null && entry !== undefined);
  }
  if (value && typeof value === "object") {
    const previousObject = previous && typeof previous === "object"
      && !Array.isArray(previous) && (value.id ?? null) === (previous.id ?? null) ? previous : null;
    const out = {};
    let count = 0;
    for (const [key, val] of Object.entries(value)) {
      if (count >= MAX_OBJECT_KEYS) break;
      if (!/^[a-zA-Z0-9_-]{1,60}$/.test(key)) continue;
      if (["__proto__", "constructor", "prototype", "hasOwnProperty"].includes(key)) continue;
      const sanitized = sanitizeSectionValue(val, depth + 1, key,
        previousObject && Object.hasOwn(previousObject, key) ? previousObject[key] : null, lodgingDetails);
      if (sanitized !== null && sanitized !== undefined) {
        out[key] = sanitized;
        count += 1;
      }
    }
    return out;
  }
  return null;
}

exports.adminUpsertSection = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);

    const { nodeKey, data } = request.data || {};
    if (!nodeKey || typeof data !== "object" || data === null) {
      throw new HttpsError("invalid-argument", "Faltan parámetros requeridos.");
    }
    if (!SECTION_NODES.has(nodeKey)) {
      throw new HttpsError(
        "invalid-argument",
        "Nodo de contenido no permitido.",
      );
    }

    if (
      nodeKey === "siteSettings" &&
      Object.keys(data).some(
        (key) => !["stats", "place", "contact", "social"].includes(key),
      )
    ) {
      throw new HttpsError(
        "invalid-argument",
        "siteSettings solo admite stats, place, contact y social.",
      );
    }

    const result = await commitContent({
      database: getRtdb(admin), target: contentTarget({ kind: "section", nodeKey }),
      expectedRevision: assertExpectedRevision(request.data),
      actor: await requesterActor(request), action: "content.section.upsert",
      transform: (before) => {
        // Validate URL changes against the very snapshot protected by CAS.
        // Existing legacy images may remain, but cannot be introduced or moved
        // to a different publication/field by this exception.
        const sanitized = sanitizeSectionValue(data, 0, "", before, nodeKey === "hospedajes");
        if (!sanitized || typeof sanitized !== "object") {
          throw new HttpsError("invalid-argument", "Contenido inválido.");
        }
        return sanitized;
      },
    });
    await logAdminAction(
      { db, FieldValue, logger },
      request.auth?.uid,
      "content.section.upsert",
      { nodeKey },
    );

    return result;
  },
);

exports.adminDeleteContent = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    const role = await verifyRole(db, request.auth?.uid, [
      ROLE_ADMIN,
    ], request.auth?.token);
    const { nodeKey, id } = request.data || {};
    if (!nodeKey || !id) {
      throw new HttpsError("invalid-argument", "Faltan parámetros requeridos.");
    }

    if (!CONTENT_NODES.has(nodeKey)) {
      throw new HttpsError(
        "invalid-argument",
        "Nodo de contenido no permitido.",
      );
    }

    assertValidContentId(id);
    const kind = normalizeContentKind(request.data?.kind, role);
    if (role === ROLE_EDITOR && kind !== "listing") {
      throw new HttpsError(
        "permission-denied",
        "Los editores solo pueden eliminar publicaciones individuales propias.",
      );
    }
    const result = await commitContent({
      database: getRtdb(admin), target: contentTarget({ kind, nodeKey, id }),
      expectedRevision: assertExpectedRevision(request.data),
      actor: await requesterActor(request), action: "content.delete",
      transform: (before) => {
        if (before === null) throw new HttpsError("not-found", "La publicación ya no existe.");
        assertEditorOwnsExistingContent(role, request.auth.uid, valueSnapshot(before), "eliminar");
        return null;
      },
    });
    await logAdminAction(
      { db, FieldValue, logger },
      request.auth?.uid,
      "content.delete",
      {
        kind,
        nodeKey,
        id,
      },
    );
    return result;
  },
);

/**
 * RF-ADM-01: el administrador aprueba una publicación pendiente de un editor.
 * Mueve el contenido de `contentPending` al nodo público `content`.
 */
exports.aprobarPublicacion = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
    const input = request.data || {};
    const result = await decideEditorSubmission({
      database: getRtdb(admin), pendingId: input.pendingId,
      actor: await requesterActor(request), decision: "approve",
      hasExpectedRevision: Object.hasOwn(input, "expectedRevision"),
      expectedRevision: Object.hasOwn(input, "expectedRevision") ? assertExpectedRevision(input) : undefined,
    });
    await projectReceipt(result.record);
    return result.receipt;
  },
);

exports.rechazarPublicacion = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
    const result = await decideEditorSubmission({
      database: getRtdb(admin), pendingId: request.data?.pendingId,
      actor: await requesterActor(request), decision: "reject", reason: request.data?.reason,
    });
    await projectReceipt(result.record);
    return result.receipt;
  },
);

async function ownSubmission(uid, input) {
  assertSafeKey(uid, "Usuario");
  const pendingId = input?.submissionId
    ? submissionKey(uid, assertSubmissionId(input.submissionId)) : assertSafeKey(input?.pendingId, "ID de publicación");
  const snapshot = await getRtdb(admin).ref(`contentSubmissions/${uid}/${pendingId}`).get();
  const record = snapshot.val();
  if (!record || record.ownerUid !== uid) throw new HttpsError("not-found", "El envío no existe para tu cuenta.");
  await projectReceipt(record);
  return record;
}

exports.editorGetSubmission = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_EDITOR], request.auth?.token);
    const record = await ownSubmission(request.auth.uid, request.data);
    return { submission: submissionEntry(record), receipt: receiptResponse(record) };
  },
);

exports.editorListSubmissions = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    const uid = request.auth?.uid;
    await verifyRole(db, uid, [ROLE_EDITOR], request.auth?.token);
    const input = request.data || {};
    const limit = input.limit ?? 20;
    if (!Number.isInteger(limit) || limit < 1 || limit > 20) throw new HttpsError("invalid-argument", "El límite debe estar entre 1 y 20.");
    if (input.estado && !SUBMISSION_STATES.has(input.estado)) throw new HttpsError("invalid-argument", "Estado de envío inválido.");
    if (input.nodeKey && !CONTENT_NODES.has(input.nodeKey)) throw new HttpsError("invalid-argument", "Módulo inválido.");
    if (input.submissionId) {
      const record = await ownSubmission(uid, input);
      const entries = [submissionEntry(record)].filter(entry => (!input.estado || entry.estado === input.estado) && (!input.nodeKey || entry.nodeKey === input.nodeKey));
      return { entries, submissions: entries, nextCursor: null };
    }
    assertSafeKey(uid, "Usuario");
    if (input.cursor != null) assertSafeKey(input.cursor, "Cursor");
    const legacy = (await getRtdb(admin).ref("contentPending").orderByChild("ownerUid").equalTo(uid).get()).val() || {};
    await adoptLegacySubmissions({ database: getRtdb(admin), uid, records: Object.keys(legacy).map(pendingId => ({ pendingId })) });
    const snapshot = await getRtdb(admin).ref(`contentSubmissions/${uid}`).get();
    const records = Object.values(snapshot.val() || {}).filter(record => record.ownerUid === uid)
      .filter(record => (!input.estado || record.estado === input.estado) && (!input.nodeKey || record.nodeKey === input.nodeKey))
      .sort((a, b) => b.createdAt - a.createdAt || b.pendingId.localeCompare(a.pendingId));
    const offset = input.cursor ? records.findIndex(record => record.pendingId === input.cursor) + 1 : 0;
    if (input.cursor && offset === 0) throw new HttpsError("invalid-argument", "El cursor no corresponde a este historial filtrado.");
    const page = records.slice(offset, offset + limit);
    await Promise.all(page.map(projectReceipt));
    const entries = page.map(submissionEntry);
    return { entries, submissions: entries, nextCursor: offset + page.length < records.length ? page.at(-1).pendingId : null };
  },
);

// Publication revisions are computed from the same snapshot returned to the
// editor. Nothing private is added below the publicly readable /content node.
exports.adminGetContentState = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    const role = await verifyRole(db, request.auth?.uid, [ROLE_ADMIN, ROLE_EDITOR], request.auth?.token);
    const target = contentTarget(request.data);
    if (role === ROLE_EDITOR && target.kind !== "listing") {
      throw new HttpsError("permission-denied", "Los editores solo pueden consultar sus publicaciones individuales.");
    }
    const snapshot = await getRtdb(admin).ref(target.path).get();
    const data = snapshot.val();
    assertEditorOwnsExistingContent(role, request.auth.uid, snapshot, "consultar");
    return { data, revision: contentRevision(data) };
  },
);

exports.adminListContentHistory = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
    const input = request.data || {};
    const target = input.nodeKey ? contentTarget(input) : null;
    if (!target && (input.kind || input.id)) {
      throw new HttpsError("invalid-argument", "Indica la sección del historial.");
    }
    const limit = input.limit ?? 20;
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new HttpsError("invalid-argument", "El límite del historial debe estar entre 1 y 100.");
    }
    const root = (await getRtdb(admin).ref().get()).val() || {};
    const entries = Object.values(root.contentHistory || {})
      .filter((entry) => !target || entry.targetKey === target.key)
      .sort((a, b) => (b.sequence || 0) - (a.sequence || 0) || b.createdAt - a.createdAt || b.versionId.localeCompare(a.versionId))
      .slice(0, limit).map(versionMetadata);
    return {
      entries, maxVersionsPerTarget: MAX_TARGET_VERSIONS,
      ...(target ? { revision: contentRevision(getPath(root, target.path)) } : {}),
    };
  },
);

async function loadContentVersion(input) {
  const target = contentTarget(input);
  const versionId = input?.versionId;
  if (typeof versionId !== "string" || !versionId) {
    throw new HttpsError("invalid-argument", "Selecciona una versión del historial.");
  }
  assertValidContentId(versionId);
  const root = (await getRtdb(admin).ref().get()).val() || {};
  const entry = root.contentHistory?.[versionId];
  if (!entry || entry.targetKey !== target.key) {
    throw new HttpsError("not-found", "La versión no existe o ya salió del período de conservación.");
  }
  return { target, entry, revision: contentRevision(getPath(root, target.path)) };
}

exports.adminGetContentVersion = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
    const { entry, revision } = await loadContentVersion(request.data);
    return {
      revision,
      version: {
        ...versionMetadata(entry),
        before: decodeSnapshot(entry.beforeSnapshot),
        after: decodeSnapshot(entry.afterSnapshot),
      },
    };
  },
);

exports.adminRestoreContentVersion = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
    const expectedRevision = assertExpectedRevision(request.data);
    const restorePoint = request.data?.restorePoint || "after";
    if (!["before", "after"].includes(restorePoint)) {
      throw new HttpsError("invalid-argument", "Selecciona el estado anterior o posterior de la versión.");
    }
    const { target, entry } = await loadContentVersion(request.data);
    const restored = decodeSnapshot(restorePoint === "before" ? entry.beforeSnapshot : entry.afterSnapshot);
    const result = await commitContent({
      database: getRtdb(admin), target, expectedRevision,
      actor: await requesterActor(request), action: "content.restore",
      restoredFrom: { versionId: entry.versionId, restorePoint },
      transform: () => restored,
    });
    await logAdminAction({ db, FieldValue, logger }, request.auth.uid, "content.restore", {
      ...publicTarget(target), versionId: result.versionId, restoredFrom: entry.versionId, restorePoint,
    });
    return result;
  },
);

exports.adminCreateUser = onCall({ cors: allowedOrigins, region: "us-central1" }, async (request) => {
  await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
  const { email, password, displayName, role } = request.data || {};
  assertNewUserCredentials({ email, password, displayName });
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();
  const normalizedDisplayName = String(displayName || "").trim();
  const normalizedRole = assertRole(role);

  if (!normalizedEmail || !password || !normalizedDisplayName || !role) {
    throw new HttpsError("invalid-argument", "Faltan datos de usuario.");
  }
  if (normalizedRole === ROLE_ADMIN) {
    throw new HttpsError("failed-precondition", "Crea la cuenta como visualizador y verifica su correo antes de asignar el rol administrador.");
  }

  let userRecord;
  try {
    userRecord = await admin.auth().createUser({
      email: normalizedEmail,
      password,
      displayName: normalizedDisplayName,
    });
  } catch (e) {
    logger.error("user.create.failed", { code: "auth-user-create-failed" });
    throw new HttpsError("internal", "No se pudo crear la cuenta.");
  }

  const uid = userRecord.uid;

  try {
    await admin.auth().setCustomUserClaims(uid, { role: normalizedRole });
  } catch (e) {
    logger.error("user.claims.failed", { code: "auth-claims-write-failed" });
    await admin.auth().deleteUser(uid);
    throw new HttpsError("internal", "No se pudieron asignar los permisos de la cuenta.");
  }


  const batch = db.batch();
  const publicRef = db.collection("usersPublic").doc(uid);
  const privateRef = db.collection("usersPrivate").doc(uid);

  batch.set(publicRef, {
    uid,
    displayName: normalizedDisplayName,
    role: normalizedRole,
    active: true,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  batch.set(privateRef, {
    uid,
    email: normalizedEmail,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  try {
    await batch.commit();
    await logAdminAction(
      { db, FieldValue, logger },
      request.auth?.uid,
      "user.create",
      {
        uid,
        role: normalizedRole,
      },
    );
  } catch (e) {
    logger.error("user.profile.failed", { code: "profile-create-failed" });
    await admin
      .auth()
      .deleteUser(uid)
      .catch(() => {
        logger.warn("user.rollback.failed", { code: "auth-user-rollback-failed" });
      });
    throw new HttpsError("internal", "No se pudo guardar el perfil de la cuenta.");
  }

  await refreshUserAccess(uid);
  return {
    success: true,
    user: {
      uid,
      email: normalizedEmail,
      displayName: normalizedDisplayName,
      role: normalizedRole,
      active: true,
    },
  };
});

exports.adminListUsers = onCall({ cors: allowedOrigins, region: "us-central1" }, async (request) => {
  await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);

  const authUsers = [];
  let pageToken;

  do {
    const result = await admin.auth().listUsers(1000, pageToken);
    authUsers.push(...result.users);
    pageToken = result.pageToken;
  } while (pageToken);

  const [publicSnapshot, privateSnapshot] = await Promise.all([
    db.collection("usersPublic").get(),
    db.collection("usersPrivate").get(),
  ]);

  const publicByUid = new Map(
    publicSnapshot.docs.map((entry) => [entry.id, entry.data()]),
  );
  const privateByUid = new Map(
    privateSnapshot.docs.map((entry) => [entry.id, entry.data()]),
  );

  const users = authUsers.map((authUser) => {
    const publicProfile = publicByUid.get(authUser.uid) || {};
    const privateProfile = privateByUid.get(authUser.uid) || {};
    const role = normalizeRole(
      publicProfile.role || authUser.customClaims?.role || ROLE_VIEWER,
    );

    return {
      uid: authUser.uid,
      email: String(authUser.email || privateProfile.email || "")
        .trim()
        .toLowerCase(),
      displayName:
        String(
          publicProfile.displayName ||
            authUser.displayName ||
            authUser.email ||
            "Usuario",
        ).trim() || "Usuario",
      role,
      active:
        typeof publicProfile.active === "boolean"
          ? publicProfile.active
          : !authUser.disabled,
      disabled: Boolean(authUser.disabled),
      emailVerified: authUser.emailVerified === true,
      deletedAt: privateProfile.deletedAt || publicProfile.deletedAt || null,
    };
  });

  users.sort((a, b) => a.email.localeCompare(b.email));

  return { users };
});

exports.adminUpdateUserRole = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
    const { uid, role } = request.data || {};

    if (!uid || !role) {
      throw new HttpsError("invalid-argument", "Faltan datos.");
    }

    assertDocumentId(uid, "ID de usuario");
    const normalizedRole = assertRole(role);
    const targetUser = await admin.auth().getUser(uid).catch(() => null);
    if (!targetUser) {
      throw new HttpsError("not-found", "El usuario no existe en Firebase Auth.");
    }
    if (targetUser.disabled || (normalizedRole === ROLE_ADMIN && !targetUser.emailVerified)) {
      throw new HttpsError("failed-precondition", "El usuario debe estar activo y tener el correo verificado para recibir privilegios administrativos.");
    }
    await updateUserAccessProfile({
      db, authService: admin.auth(), uid, authUser: targetUser,
      publicData: {
        displayName: targetUser?.displayName || targetUser?.email || "Usuario",
        role: normalizedRole,
        active: true,
        updatedAt: FieldValue.serverTimestamp(),
      },
    });
    await admin.auth().setCustomUserClaims(uid, {
      ...(targetUser.customClaims || {}),
      role: normalizedRole,
    });
    await refreshUserAccess(uid);

    await logAdminAction(
      { db, FieldValue, logger },
      request.auth?.uid,
      "user.role.update",
      { uid, role: normalizedRole },
    );

    return { success: true };
  },
);

exports.adminDeleteUser = onCall({ cors: allowedOrigins, region: "us-central1" }, async (request) => {
  await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
  const { uid } = request.data || {};

  if (!uid) {
    throw new HttpsError("invalid-argument", "Falta el ID del usuario.");
  }
  assertDocumentId(uid, "ID de usuario");

  if (uid === request.auth.uid) {
    throw new HttpsError(
      "invalid-argument",
      "No puedes eliminar tu propio usuario.",
    );
  }

  const targetUser = await admin.auth().getUser(uid).catch(() => null);
  if (!targetUser) throw new HttpsError("not-found", "El usuario no existe en Firebase Auth.");
  await updateUserAccessProfile({
    db, authService: admin.auth(), uid, authUser: targetUser,
    publicData: { active: false, updatedAt: FieldValue.serverTimestamp() },
    privateData: { deletedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() },
  });
  await admin.auth().setCustomUserClaims(uid, { role: ROLE_VIEWER });
  await admin.auth().updateUser(uid, { disabled: true });
  await admin.auth().revokeRefreshTokens(uid);
  await refreshUserAccess(uid);

  await logAdminAction(
    { db, FieldValue, logger },
    request.auth?.uid,
    "user.delete",
    { uid },
  );
  return { success: true };
});

exports.asignarRol = onCall({ cors: allowedOrigins, region: "us-central1" }, async (request) => {
  await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);

  const { targetUid, newRole } = request.data || {};
  assertDocumentId(targetUid, "ID de usuario");
  const normalizedRole = assertRole(newRole);

  if (!targetUid || !normalizedRole) {
    throw new HttpsError(
      "invalid-argument",
      "Faltan parámetros requeridos: targetUid y newRole."
    );
  }

  try {
    const targetUser = await admin.auth().getUser(targetUid).catch(() => null);
    if (!targetUser) throw new HttpsError("not-found", "El usuario no existe en Firebase Auth.");
    if (targetUser.disabled || (normalizedRole === ROLE_ADMIN && !targetUser.emailVerified)) {
      throw new HttpsError("failed-precondition", "El usuario debe estar activo y tener el correo verificado para recibir privilegios administrativos.");
    }
    await updateUserAccessProfile({
      db, authService: admin.auth(), uid: targetUid, authUser: targetUser,
      publicData: {
        displayName: targetUser?.displayName || targetUser?.email || "Usuario",
        role: normalizedRole,
        active: true,
        updatedAt: FieldValue.serverTimestamp(),
      },
    });
    await admin.auth().setCustomUserClaims(targetUid, { ...targetUser.customClaims, role: normalizedRole });
    await refreshUserAccess(targetUid);

    await logAdminAction(
      { db, FieldValue, logger },
      request.auth.uid,
      "user.role.assign",
      { targetUid, role: normalizedRole }
    );

    return { success: true };
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    logger.error("user.role.failed", { code: "user-role-write-failed" });
    throw new HttpsError("internal", "No se pudo actualizar el rol.");
  }
});

// Borrado de encuestas de satisfacción. Se hace por Cloud Function (Admin SDK)
// porque las reglas de Firestore exigen el custom claim `role`, que el admin
// semilla puede no tener; aquí se valida el rol contra el documento usersPublic.
exports.adminDeleteSurvey = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
    const { id } = request.data || {};

    if (!id || typeof id !== "string") {
      throw new HttpsError("invalid-argument", "Falta el ID de la encuesta.");
    }
    assertDocumentId(id, "ID de encuesta");

    return deleteSurveyRecord({ db, FieldValue, id, actorUid: request.auth.uid });
  },
);

// Borrado de mensajes de contacto. Misma razón que adminDeleteSurvey: las
// reglas exigen el custom claim, así que el borrado pasa por el Admin SDK.
exports.adminDeleteContactMessage = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
    const { id } = request.data || {};

    if (!id || typeof id !== "string") {
      throw new HttpsError("invalid-argument", "Falta el ID del mensaje.");
    }
    assertDocumentId(id, "ID de mensaje");

    await db.collection("mensajes_contacto").doc(id).delete();

    await logAdminAction(
      { db, FieldValue, logger },
      request.auth?.uid,
      "contact.delete",
      { id },
    );

    return { success: true };
  },
);

const REVIEW_STATES = ["pendiente", "aprobada", "rechazada"];

// Moderación de reseñas: cambiar estado. Pasa por el Admin SDK para no depender
// del custom claim que la regla isAdmin() exige.
exports.adminUpdateReviewStatus = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
    const { id, estado } = request.data || {};

    if (!id || typeof id !== "string") {
      throw new HttpsError("invalid-argument", "Falta el ID de la reseña.");
    }
    assertDocumentId(id, "ID de reseña");

    if (!REVIEW_STATES.includes(estado)) {
      throw new HttpsError("invalid-argument", "Estado de reseña inválido.");
    }

    return moderateReview({
      db, FieldValue, id, estado, reason: request.data?.reason,
      expectedEstado: request.data?.expectedEstado, actorUid: request.auth.uid,
    });
  },
);

// Borrado de reseñas turísticas vía Admin SDK.
exports.adminDeleteReview = onCall(
  { cors: allowedOrigins, region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
    const { id } = request.data || {};

    if (!id || typeof id !== "string") {
      throw new HttpsError("invalid-argument", "Falta el ID de la reseña.");
    }
    assertDocumentId(id, "ID de reseña");

    await db.collection("resenas_turisticas").doc(id).delete();

    await logAdminAction(
      { db, FieldValue, logger },
      request.auth?.uid,
      "review.delete",
      { id },
    );

    return { success: true };
  },
);

// Sincroniza el custom claim `role` del usuario autenticado con el rol que
// tiene en usersPublic. Resuelve el arranque del admin semilla (rol en
// Firestore pero no en el token) y mantiene el claim al día tras cambios de rol.
// No permite escalar privilegios: el rol se toma de usersPublic, documento que
// solo un administrador puede elevar.
exports.sincronizarMiRol = onCall({ cors: allowedOrigins, region: "us-central1" }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError("unauthenticated", "Debes iniciar sesión.");
  }
  if (!Number.isFinite(request.auth.token.auth_time)
    || request.auth.token.auth_time <= Date.now() / 1000 - 86400) {
    throw new HttpsError("unauthenticated", "La sesión ha caducado. Inicia sesión de nuevo.");
  }

  const snapshot = await db.collection("usersPublic").doc(uid).get();
  if (!snapshot.exists) {
    throw new HttpsError("permission-denied", "Perfil no encontrado.");
  }

  const data = snapshot.data() || {};
  if (data.active !== true) {
    throw new HttpsError("permission-denied", "Usuario inactivo.");
  }

  const role = normalizeRole(data.role);
  const authUser = await admin.auth().getUser(uid).catch(() => null);
  if (!authUser || authUser.disabled) {
    throw new HttpsError("permission-denied", "Usuario inactivo.");
  }
  const revokedBefore = Math.floor(Date.parse(authUser.tokensValidAfterTime || "") / 1000);
  if (Number.isFinite(revokedBefore) && Number(request.auth.token.auth_time || 0) < revokedBefore) {
    throw new HttpsError("unauthenticated", "La sesión ha caducado. Inicia sesión de nuevo.");
  }
  const requiresEmailVerification = role === ROLE_ADMIN && authUser.emailVerified !== true;
  const claimRole = requiresEmailVerification ? ROLE_VIEWER : role;
  const currentClaim = request.auth.token.role || null;
  const updated = currentClaim !== claimRole || request.auth.token.email_verified !== authUser.emailVerified;

  if (updated) {
    await admin.auth().setCustomUserClaims(uid, { ...authUser.customClaims, role: claimRole });
  }

  await refreshUserAccess(uid);
  return { role, updated, emailVerified: authUser.emailVerified === true, requiresEmailVerification };
});
