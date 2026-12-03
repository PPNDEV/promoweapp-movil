const { onCall, HttpsError } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const { createHash } = require("node:crypto");
const { getRtdb } = require("./lib/rtdb");
const { logAdminAction } = require("./lib/audit");
const {
  sanitizeItemData,
  isFirebaseStorageUrl,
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
  if (!id) return;
  if (typeof id !== "string" || /[.#$\[\]/]/.test(id) || id.length > 120) {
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

function applyOwnershipMetadata(payload, snapshot, request) {
  const existing = snapshot.exists() ? snapshot.val() || {} : null;
  const uid = request.auth?.uid;

  payload.updatedAt = admin.database.ServerValue.TIMESTAMP;
  payload.updatedByUid = uid;

  if (existing) {
    payload.createdAt = existing.createdAt || admin.database.ServerValue.TIMESTAMP;
    payload.ownerUid = existing.ownerUid || uid;
    return payload;
  }

  payload.createdAt = admin.database.ServerValue.TIMESTAMP;
  payload.ownerUid = uid;
  return payload;
}

/**
 * RF-EDI-03/04: las publicaciones de un editor no se publican directamente.
 * Se guardan en `contentPending` con estado "pendiente" hasta que el admin las
 * apruebe. Al editar una publicación aprobada, la original permanece pública.
 */
async function submitEditorPendingContent({
  request,
  kind,
  nodeKey,
  id,
  payload,
  submissionId,
}) {
  const uid = request.auth?.uid;
  const contentNodeRef = getRtdb(admin).ref(getContentNodePath(kind, nodeKey));

  let targetId = id;
  let isEdit = false;

  if (targetId) {
    const existingSnapshot = await contentNodeRef.child(targetId).get();
    if (existingSnapshot.exists()) {
      assertEditorOwnsExistingContent(
        ROLE_EDITOR,
        uid,
        existingSnapshot,
        "editar",
      );
      isEdit = true;
    }
  } else {
    targetId = contentNodeRef.push().key;
  }

  const queue = getRtdb(admin).ref("contentPending");
  const pendingRef = submissionId
    ? queue.child(createHash("sha256").update(`${uid}:${submissionId}`).digest("hex"))
    : queue.push();
  const pending = {
    kind,
    nodeKey,
    targetId,
    isEdit,
    estado: "pendiente",
    data: payload,
    ownerUid: uid,
    createdAt: admin.database.ServerValue.TIMESTAMP,
  };
  if (submissionId) {
    const receipt = await pendingRef.transaction((current) =>
      current == null ? pending : undefined,
    );
    if (!receipt.committed) {
      const previous = receipt.snapshot.val() || (await pendingRef.get()).val();
      return { success: true, pending: previous?.estado === "pendiente", id: previous?.targetId };
    }
  } else {
    await pendingRef.set(pending);
  }

  await logAdminAction(
    { db, FieldValue: admin.firestore.FieldValue, logger },
    uid,
    "content.submit",
    { kind, nodeKey, targetId, pendingId: pendingRef.key },
  );

  return { success: true, pending: true, id: targetId };
}

exports.adminUpsertContent = onCall(
  { region: "us-central1" },
  async (request) => {
    const role = await verifyRole(db, request.auth?.uid, [
      ROLE_ADMIN,
      ROLE_EDITOR,
    ]);
    const { nodeKey, itemData, id, submissionId } = request.data || {};
    if (submissionId != null && (typeof submissionId !== "string" || !/^[a-zA-Z0-9_-]{16,64}$/.test(submissionId))) {
      throw new HttpsError("invalid-argument", "Identificador de envío inválido.");
    }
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

    if (role === ROLE_EDITOR) {
      return submitEditorPendingContent({
        request,
        kind,
        nodeKey,
        id,
        payload,
        submissionId,
      });
    }

    const nodeRef = getRtdb(admin).ref(getContentNodePath(kind, nodeKey));
    let targetRef;
    let targetId = id;

    if (targetId) {
      targetRef = nodeRef.child(targetId);
    } else {
      targetRef = nodeRef.push();
      targetId = targetRef.key;
    }

    const existingSnapshot = await targetRef.get();
    assertEditorOwnsExistingContent(
      role,
      request.auth?.uid,
      existingSnapshot,
      "editar",
    );
    applyOwnershipMetadata(payload, existingSnapshot, request);
    payload.id = targetId;

    await targetRef.set(payload);
    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
      request.auth?.uid,
      "content.upsert",
      {
        kind,
        nodeKey,
        id: targetId,
      },
    );
    return { success: true, id: targetId };
  },
);

// ---------------------------------------------------------------------------
// Edición de SECCIONES editoriales completas (contenido anidado).
// Algunos nodos no son listas planas de tarjetas sino objetos por secciones
// (p. ej. gastronomia = { jambeli: [...], sanGregorio: [...] }). Esta función
// guarda el nodo completo de una sola vez. Solo administradores.
// ---------------------------------------------------------------------------
const SECTION_NODES = new Set([
  "actividades",
  "blog",
  "comoLlegar",
  "destinos",
  "gastronomia",
  "hospedajes",
  "floraFauna",
  "eventos",
  "cooperativas",
  "galeria",
  "heroSlides",
  "paquetes",
  "portada",
  "siteSettings",
]);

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

function sanitizeSectionValue(value, depth = 0, fieldName = "") {
  if (depth > MAX_SECTION_DEPTH) {
    return null;
  }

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
      !isFirebaseStorageUrl(sanitized)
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
      .map((entry) => sanitizeSectionValue(entry, depth + 1, fieldName))
      .filter((entry) => entry !== null && entry !== undefined);
  }
  if (value && typeof value === "object") {
    const out = {};
    let count = 0;
    for (const [key, val] of Object.entries(value)) {
      if (count >= MAX_OBJECT_KEYS) break;
      if (!/^[a-zA-Z0-9_-]{1,60}$/.test(key)) continue;
      const sanitized = sanitizeSectionValue(val, depth + 1, key);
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
  { region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);

    const { nodeKey, data } = request.data;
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

    const sanitized = sanitizeSectionValue(data);
    if (!sanitized || typeof sanitized !== "object") {
      throw new HttpsError("invalid-argument", "Contenido inválido.");
    }

    await getRtdb(admin).ref(`content/${nodeKey}`).set(sanitized);
    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
      request.auth?.uid,
      "content.section.upsert",
      { nodeKey },
    );

    return { success: true };
  },
);

exports.adminDeleteContent = onCall(
  { region: "us-central1" },
  async (request) => {
    const role = await verifyRole(db, request.auth?.uid, [
      ROLE_ADMIN,
      ROLE_EDITOR,
    ]);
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
    const targetRef = getRtdb(admin).ref(
      `${getContentNodePath(kind, nodeKey)}/${id}`,
    );
    const existingSnapshot = await targetRef.get();
    assertEditorOwnsExistingContent(
      role,
      request.auth?.uid,
      existingSnapshot,
      "eliminar",
    );

    await targetRef.remove();
    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
      request.auth?.uid,
      "content.delete",
      {
        kind,
        nodeKey,
        id,
      },
    );
    return { success: true };
  },
);

/**
 * RF-ADM-01: el administrador aprueba una publicación pendiente de un editor.
 * Mueve el contenido de `contentPending` al nodo público `content`.
 */
exports.aprobarPublicacion = onCall(
  { region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);
    const pendingId = String(request.data?.pendingId || "").trim();
    if (!pendingId) {
      throw new HttpsError("invalid-argument", "Falta el ID de la publicación.");
    }

    const pendingRef = getRtdb(admin).ref(`contentPending/${pendingId}`);
    const pendingSnapshot = await pendingRef.get();
    if (!pendingSnapshot.exists()) {
      throw new HttpsError("not-found", "La publicación pendiente no existe.");
    }

    const pending = pendingSnapshot.val() || {};
    if (pending.estado !== "pendiente") {
      throw new HttpsError("failed-precondition", "La publicación ya fue revisada.");
    }
    const { nodeKey, targetId, data, ownerUid } = pending;
    const kind = normalizeContentKind(pending.kind || "listing", ROLE_EDITOR);
    if (!CONTENT_NODES.has(nodeKey) || !targetId || !data) {
      throw new HttpsError(
        "failed-precondition",
        "La publicación pendiente está incompleta.",
      );
    }

    assertValidContentId(targetId);
    const targetPath = `${getContentNodePath(kind, nodeKey)}/${targetId}`;
    const targetRef = getRtdb(admin).ref(targetPath);
    const existingSnapshot = await targetRef.get();
    assertEditorOwnsExistingContent(ROLE_EDITOR, ownerUid, existingSnapshot, "editar");
    const decision = await pendingRef.transaction((current) => {
      if (!current) return null;
      if (current.estado !== "pendiente") return undefined;
      return { ...current, moderationDecision: "approve" };
    });
    if (!decision.committed || !decision.snapshot.exists()) {
      throw new HttpsError("failed-precondition", "La publicación ya fue revisada.");
    }
    const payload = { ...data };

    payload.updatedAt = admin.database.ServerValue.TIMESTAMP;
    payload.updatedByUid = request.auth.uid;

    if (existingSnapshot.exists()) {
      const existing = existingSnapshot.val() || {};
      payload.createdAt = existing.createdAt || admin.database.ServerValue.TIMESTAMP;
      payload.ownerUid = existing.ownerUid || ownerUid;
    } else {
      payload.createdAt = admin.database.ServerValue.TIMESTAMP;
      payload.ownerUid = ownerUid;
    }
    payload.id = targetId;

    await getRtdb(admin).ref().update({
      [targetPath]: payload,
      [`contentPending/${pendingId}`]: {
        ...pending,
        estado: "aprobado",
        reviewedAt: admin.database.ServerValue.TIMESTAMP,
      },
    });
    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
      request.auth.uid,
      "content.approve",
      { kind, nodeKey, targetId, pendingId },
    );

    return { success: true };
  },
);

/**
 * RF-ADM-01: el administrador rechaza (descarta) una publicación pendiente.
 * La publicación original aprobada, si existía, permanece intacta.
 */
exports.rechazarPublicacion = onCall(
  { region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);
    const pendingId = String(request.data?.pendingId || "").trim();
    if (!pendingId) {
      throw new HttpsError("invalid-argument", "Falta el ID de la publicación.");
    }

    const pendingRef = getRtdb(admin).ref(`contentPending/${pendingId}`);
    const reason = String(request.data?.reason || "").trim().slice(0, 500);
    const decision = await pendingRef.transaction((pending) => {
      if (!pending) return null;
      if (pending.estado !== "pendiente" || pending.moderationDecision === "approve") {
        return undefined;
      }
      return {
        ...pending,
        estado: "rechazado",
        reason: reason || "La publicación requiere correcciones. Contacta con la administración.",
        reviewedAt: admin.database.ServerValue.TIMESTAMP,
      };
    });
    if (!decision.committed || !decision.snapshot.exists()) {
      throw new HttpsError("failed-precondition", "La publicación ya fue revisada o se está aprobando.");
    }
    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
      request.auth.uid,
      "content.reject",
      { pendingId },
    );

    return { success: true };
  },
);

exports.editorListSubmissions = onCall({ region: "us-central1" }, async (request) => {
  const uid = request.auth?.uid;
  await verifyRole(db, uid, [ROLE_EDITOR]);
  const snapshot = await getRtdb(admin).ref("contentPending")
    .orderByChild("ownerUid").equalTo(uid).get();
  const submissions = [];
  snapshot.forEach((child) => {
    const { nodeKey, targetId, estado, data, reason, createdAt, reviewedAt } = child.val();
    submissions.push({ id: child.key, nodeKey, targetId, estado, data, reason: reason || "", createdAt, reviewedAt: reviewedAt || null });
  });
  return { submissions: submissions.sort((a, b) => b.createdAt - a.createdAt) };
});

exports.adminCreateUser = onCall({ region: "us-central1" }, async (request) => {
  await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);
  const { email, password, displayName, role } = request.data;
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();
  const normalizedDisplayName = String(displayName || "").trim();
  const normalizedRole = normalizeRole(role);

  if (!normalizedEmail || !password || !normalizedDisplayName || !role) {
    throw new HttpsError("invalid-argument", "Faltan datos de usuario.");
  }

  let userRecord;
  try {
    userRecord = await admin.auth().createUser({
      email: normalizedEmail,
      password,
      displayName: normalizedDisplayName,
    });
  } catch (e) {
    logger.error("Error creating auth user", e);
    throw new HttpsError("internal", e.message);
  }

  const uid = userRecord.uid;

  try {
    await admin.auth().setCustomUserClaims(uid, { role: normalizedRole });
  } catch (e) {
    logger.error("Error setting custom claims", e);
    await admin.auth().deleteUser(uid);
    throw new HttpsError("internal", e.message);
  }


  const batch = db.batch();
  const publicRef = db.collection("usersPublic").doc(uid);
  const privateRef = db.collection("usersPrivate").doc(uid);

  batch.set(publicRef, {
    uid,
    displayName: normalizedDisplayName,
    role: normalizedRole,
    active: true,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  batch.set(privateRef, {
    uid,
    email: normalizedEmail,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  try {
    await batch.commit();
    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
      request.auth?.uid,
      "user.create",
      {
        uid,
        role: normalizedRole,
      },
    );
  } catch (e) {
    logger.error("Error creating Firestore user profile", e);
    await admin
      .auth()
      .deleteUser(uid)
      .catch((deleteError) => {
        logger.warn(`Could not roll back auth user ${uid}`, deleteError);
      });
    throw new HttpsError("internal", e.message);
  }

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

exports.adminListUsers = onCall({ region: "us-central1" }, async (request) => {
  await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);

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
      deletedAt: privateProfile.deletedAt || publicProfile.deletedAt || null,
    };
  });

  users.sort((a, b) => a.email.localeCompare(b.email));

  return { users };
});

exports.adminUpdateUserRole = onCall(
  { region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);
    const { uid, role } = request.data || {};

    if (!uid || !role) {
      throw new HttpsError("invalid-argument", "Faltan datos.");
    }

    const normalizedRole = normalizeRole(role);
    const targetUser = await admin.auth().getUser(uid).catch(() => null);
    if (!targetUser) {
      throw new HttpsError("not-found", "El usuario no existe en Firebase Auth.");
    }
    await admin.auth().setCustomUserClaims(uid, {
      ...(targetUser.customClaims || {}),
      role: normalizedRole,
    });

    await db.collection("usersPublic").doc(uid).set({
      displayName: targetUser?.displayName || targetUser?.email || "Usuario",
      role: normalizedRole,
      active: true,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
      request.auth?.uid,
      "user.role.update",
      { uid, role: normalizedRole },
    );

    return { success: true };
  },
);

exports.adminDeleteUser = onCall({ region: "us-central1" }, async (request) => {
  await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);
  const { uid } = request.data;

  if (!uid) {
    throw new HttpsError("invalid-argument", "Falta el ID del usuario.");
  }

  if (uid === request.auth.uid) {
    throw new HttpsError(
      "invalid-argument",
      "No puedes eliminar tu propio usuario.",
    );
  }

  const batch = db.batch();
  const publicRef = db.collection("usersPublic").doc(uid);
  const privateRef = db.collection("usersPrivate").doc(uid);

  batch.set(publicRef, {
    active: false,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true });

  batch.set(privateRef, {
    deletedAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true });
  await admin.auth().setCustomUserClaims(uid, { role: ROLE_VIEWER });
  await admin.auth().updateUser(uid, { disabled: true });
  await admin.auth().revokeRefreshTokens(uid);

  await batch.commit();
  await logAdminAction(
    { db, FieldValue: admin.firestore.FieldValue, logger },
    request.auth?.uid,
    "user.delete",
    { uid },
  );
  return { success: true };
});

exports.asignarRol = onCall({ region: "us-central1" }, async (request) => {
  await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);

  const { targetUid, newRole } = request.data;
  const normalizedRole = normalizeRole(newRole);

  if (!targetUid || !normalizedRole) {
    throw new HttpsError(
      "invalid-argument",
      "Faltan parámetros requeridos: targetUid y newRole."
    );
  }

  try {
    // 1. Inyectar custom claim
    await admin.auth().setCustomUserClaims(targetUid, { role: normalizedRole });

    // 2. Sincronizar con usersPublic para la UI
    const targetUser = await admin.auth().getUser(targetUid).catch(() => null);

    await db.collection("usersPublic").doc(targetUid).set({
      displayName: targetUser?.displayName || targetUser?.email || "Usuario",
      role: normalizedRole,
      active: true,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
      request.auth.uid,
      "user.role.assign",
      { targetUid, role: normalizedRole }
    );

    return { success: true };
  } catch (e) {
    logger.error("Error al asignar rol", e);
    throw new HttpsError("internal", e.message);
  }
});

// Borrado de encuestas de satisfacción. Se hace por Cloud Function (Admin SDK)
// porque las reglas de Firestore exigen el custom claim `role`, que el admin
// semilla puede no tener; aquí se valida el rol contra el documento usersPublic.
exports.adminDeleteSurvey = onCall(
  { region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);
    const { id } = request.data || {};

    if (!id || typeof id !== "string") {
      throw new HttpsError("invalid-argument", "Falta el ID de la encuesta.");
    }

    await db.collection("encuestas_satisfaccion").doc(id).delete();

    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
      request.auth?.uid,
      "survey.delete",
      { id },
    );

    return { success: true };
  },
);

// Borrado de mensajes de contacto. Misma razón que adminDeleteSurvey: las
// reglas exigen el custom claim, así que el borrado pasa por el Admin SDK.
exports.adminDeleteContactMessage = onCall(
  { region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);
    const { id } = request.data || {};

    if (!id || typeof id !== "string") {
      throw new HttpsError("invalid-argument", "Falta el ID del mensaje.");
    }

    await db.collection("mensajes_contacto").doc(id).delete();

    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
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
  { region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);
    const { id, estado } = request.data || {};

    if (!id || typeof id !== "string") {
      throw new HttpsError("invalid-argument", "Falta el ID de la reseña.");
    }

    if (!REVIEW_STATES.includes(estado)) {
      throw new HttpsError("invalid-argument", "Estado de reseña inválido.");
    }

    await db.collection("resenas_turisticas").doc(id).update({ estado });

    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
      request.auth?.uid,
      "review.status",
      { id, estado },
    );

    return { success: true };
  },
);

// Borrado de reseñas turísticas vía Admin SDK.
exports.adminDeleteReview = onCall(
  { region: "us-central1" },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);
    const { id } = request.data || {};

    if (!id || typeof id !== "string") {
      throw new HttpsError("invalid-argument", "Falta el ID de la reseña.");
    }

    await db.collection("resenas_turisticas").doc(id).delete();

    await logAdminAction(
      { db, FieldValue: admin.firestore.FieldValue, logger },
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
exports.sincronizarMiRol = onCall({ region: "us-central1" }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) {
    throw new HttpsError("unauthenticated", "Debes iniciar sesión.");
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
  const currentClaim = request.auth.token.role || null;
  const updated = currentClaim !== role;

  if (updated) {
    await admin.auth().setCustomUserClaims(uid, { role });
  }

  return { role, updated };
});
