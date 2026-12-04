const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const { FieldValue, Timestamp } = require("firebase-admin/firestore");
const { logAdminAction } = require("../lib/audit");
const { verifyCaptcha } = require("../lib/captcha");
const { editorMail } = require("../lib/editorNotifications");
const { refreshUserAccess } = require("../lib/accessProjection");
const { getRequestId } = require("../lib/httpUtils");
const { createRateLimiter } = require("../lib/rateLimiter");
const { getAllowedOrigins, hasValidTextFields } = require("../lib/httpUtils");
const { assertDocumentId, assertNewUserCredentials } = require("../lib/adminValidation");
const {
  ROLE_ADMIN,
  ROLE_EDITOR,
  ROLE_VIEWER,
  verifyRole,
} = require("../lib/adminAuth");

const db = admin.firestore();
const allowedOrigins = getAllowedOrigins();
const SOLICITUDES_COLLECTION = "solicitudes_editores";
const USERS_PUBLIC_COLLECTION = "usersPublic";
const USERS_PRIVATE_COLLECTION = "usersPrivate";
const ALLOWED_CATEGORIES = new Set([
  "gastronomia",
  "hospedajes",
  "eventos",
  "actividades",
  "transporte",
  "floraFauna",
  "otro",
]);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const captchaSecret = defineSecret("CAPTCHA_SECRET");
const ipHashSecret = defineSecret("IP_HASH_SECRET");
const { enforceRateLimit } = createRateLimiter({
  db,
  FieldValue,
  Timestamp,
});

function clean(value, maxLength) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function isValidEmail(value) {
  return EMAIL_REGEX.test(String(value || "").trim());
}

function isValidCedula(value) {
  const cedula = String(value || "").replace(/\D/g, "");
  if (!/^\d{10}$/.test(cedula)) return false;

  const province = Number(cedula.slice(0, 2));
  const thirdDigit = Number(cedula[2]);
  if (province < 1 || province > 24 || thirdDigit > 5) return false;

  const coefficients = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  const total = coefficients.reduce((sum, coefficient, index) => {
    const product = Number(cedula[index]) * coefficient;
    return sum + (product >= 10 ? product - 9 : product);
  }, 0);
  const verifier = total % 10 === 0 ? 0 : 10 - (total % 10);

  return verifier === Number(cedula[9]);
}

/**
 * Valida un RUC ecuatoriano (13 dígitos): persona natural (3er dígito 0-5),
 * sector público (6) o sociedad privada (9).
 */
function isValidRuc(value) {
  const ruc = String(value || "").replace(/\D/g, "");
  if (!/^\d{13}$/.test(ruc)) return false;

  const province = Number(ruc.slice(0, 2));
  if (province < 1 || province > 24) return false;

  const establishment = ruc.slice(10);
  if (establishment === "000") return false;

  const thirdDigit = Number(ruc[2]);
  if (thirdDigit < 6) {
    // Persona natural: los primeros 10 dígitos forman una cédula válida.
    return isValidCedula(ruc.slice(0, 10));
  }

  // Sector público (6) o sociedad privada/extranjera (9): validación de formato.
  return thirdDigit === 6 || thirdDigit === 9;
}

const region = "us-central1";

/**
 * RF-EDI-01: registro público de un comerciante como editor. Crea una cuenta
 * con rol `visualizador` (puede iniciar sesión pero no publicar) y deja una
 * solicitud `pendiente_ruc` para que el administrador valide el RUC y la active.
 */
exports.solicitarCuentaEditor = onCall({
  region,
  cors: allowedOrigins,
  secrets: [captchaSecret, ipHashSecret],
  enforceAppCheck: process.env.ENFORCE_APP_CHECK === "true",
}, async (request) => {
  const data = request.data || {};
  const requestId = getRequestId(request.rawRequest || { get: () => "" });
  if (!hasValidTextFields(data, {
    nombre: 120, email: 200, password: 128, ruc: 20, negocio: 160,
    isla: 80, categoria: 40, telefono: 40, captchaToken: 2000,
  })) throw new HttpsError("invalid-argument", "Datos de solicitud inválidos.");
  assertNewUserCredentials({ email: data.email, password: data.password, displayName: data.nombre });
  const nombre = clean(data.nombre, 120);
  const email = String(data.email || "")
    .trim()
    .toLowerCase();
  const password = String(data.password || "");
  const ruc = String(data.ruc || "").trim();
  const negocio = clean(data.negocio, 160);
  const isla = clean(data.isla, 80);
  const categoria = clean(data.categoria, 40);
  const telefono = clean(data.telefono, 40);
  const captchaToken = clean(data.captchaToken, 2000);
  const ip = String(request.rawRequest?.ip || request.rawRequest?.get?.("x-forwarded-for") || "unknown")
    .split(",")[0].trim();

  const rateCheck = await enforceRateLimit(`editor-request:${ip}`, 3, 30 * 60 * 1000);
  if (!rateCheck.allowed) {
    throw new HttpsError("resource-exhausted", "Demasiados intentos. Espera unos minutos.");
  }
  const secret = process.env.CAPTCHA_SECRET || captchaSecret.value() || "";
  if (!secret) {
    throw new HttpsError("unavailable", "La verificación antibot no está configurada.");
  }
  if (secret) {
    if (!captchaToken) throw new HttpsError("invalid-argument", "Confirma el CAPTCHA.");
    const captchaResult = await verifyCaptcha({
      token: captchaToken,
      secret,
      provider: process.env.CAPTCHA_PROVIDER || "turnstile",
      remoteip: ip,
      logger,
    });
    if (!captchaResult.ok) throw new HttpsError("invalid-argument", "No se pudo validar el CAPTCHA.");
  }

  if (!nombre || !negocio) {
    throw new HttpsError(
      "invalid-argument",
      "Ingresa tu nombre y el nombre de tu negocio.",
    );
  }
  if (!isValidEmail(email)) {
    throw new HttpsError("invalid-argument", "Correo electrónico no válido.");
  }
  if (password.length < 12) {
    throw new HttpsError(
      "invalid-argument",
      "La contraseña debe tener al menos 12 caracteres.",
    );
  }
  if (!isValidRuc(ruc)) {
    throw new HttpsError(
      "invalid-argument",
      "El RUC ingresado no es válido (debe tener 13 dígitos).",
    );
  }
  if (categoria && !ALLOWED_CATEGORIES.has(categoria)) {
    throw new HttpsError("invalid-argument", "Categoría de negocio no válida.");
  }

  const existing = await admin
    .auth()
    .getUserByEmail(email)
    .catch(() => null);
  if (existing) {
    throw new HttpsError(
      "already-exists",
      "Ya existe una cuenta con ese correo electrónico.",
    );
  }

  let userRecord;
  try {
    userRecord = await admin.auth().createUser({
      email,
      password,
      displayName: nombre,
      disabled: true,
    });
  } catch (error) {
    logger.error("Error creando cuenta de editor", { requestId, code: "editor-auth-create-failed" });
    throw new HttpsError("internal", "No se pudo crear la cuenta.");
  }

  const uid = userRecord.uid;

  try {
    await admin.auth().setCustomUserClaims(uid, { role: ROLE_VIEWER });

    const batch = db.batch();
    batch.set(db.collection(USERS_PUBLIC_COLLECTION).doc(uid), {
      uid,
      displayName: nombre,
      role: ROLE_VIEWER,
      active: false,
      requestStatus: "pendiente_ruc",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    batch.set(db.collection(USERS_PRIVATE_COLLECTION).doc(uid), {
      uid,
      email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    batch.set(db.collection(SOLICITUDES_COLLECTION).doc(uid), {
      uid,
      nombre,
      email,
      ruc,
      negocio,
      isla,
      categoria: categoria || "otro",
      telefono,
      estado: "pendiente_ruc",
      createdAt: FieldValue.serverTimestamp(),
    });
    batch.set(db.collection("adminNotifications").doc(`editor-request-${uid}`), {
      type: "editor-request", entityId: uid, status: "unread", requestId,
      createdAt: FieldValue.serverTimestamp(),
    });
    const notification = editorMail("editor-requested", String(process.env.EDITOR_NOTIFICATION_RECIPIENTS || "").split(",").map(value => value.trim()));
    if (notification) batch.set(db.collection("notificationOutbox").doc(`editor-request-${uid}`), notification);
    await batch.commit();
  } catch (error) {
    logger.error("Error guardando solicitud de editor", { requestId, code: "editor-request-write-failed" });
    await admin
      .auth()
      .deleteUser(uid)
      .catch((deleteError) =>
        logger.warn("No se pudo revertir la cuenta", { requestId, code: "editor-auth-rollback-failed", uid }),
      );
    throw new HttpsError("internal", "No se pudo registrar la solicitud.");
  }

  return { success: true, requestId, status: "pendiente_ruc", active: false };
});

/**
 * RF-ADM-02: el administrador valida el RUC y promueve al solicitante a editor.
 */
async function resolveEditorRequest(request, decision) {
  await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
  if (!hasValidTextFields(request.data, { uid: 128, motivo: 280 })) throw new HttpsError("invalid-argument", "Datos de solicitud inválidos.");
  const targetUid = String(request.data?.uid || "").trim();
  const motivo = clean(request.data?.motivo, 280);
  assertDocumentId(targetUid, "ID de usuario");
  if (decision === "reject" && motivo.length < 3) throw new HttpsError("invalid-argument", "Escribe el motivo del rechazo.");
  const solicitudRef = db.collection(SOLICITUDES_COLLECTION).doc(targetUid);
  const desiredState = decision === "approve" ? "aprobada" : "rechazada";
  const previous = await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(solicitudRef);
    if (!snapshot.exists) throw new HttpsError("not-found", "La solicitud no existe.");
    const current = snapshot.data();
    if ((current.decision && current.decision !== decision)
      || (["aprobada", "rechazada"].includes(current.estado) && current.estado !== desiredState)) {
      throw new HttpsError("failed-precondition", "La solicitud ya tiene otra decisión.");
    }
    // A historical approval is a receipt, never a command to undo a later
    // suspension or role change. Replays must not modify Auth or the profile.
    if (current.estado === desiredState && (!current.decisionStatus || current.decisionStatus === "completed")) {
      return { ...current, completedReplay: true };
    }
    transaction.set(solicitudRef, { decision, decisionStatus: "provisioning", decisionActor: current.decisionActor || request.auth.uid,
      ...(decision === "reject" ? { decisionReason: current.decisionReason || motivo } : {}),
    }, { merge: true });
    return current;
  });
  if (previous.completedReplay) return { success: true, status: desiredState, replay: true, notificationStatus: "already-queued" };
  // Auth and Firestore cannot share a transaction. A durable decision lock
  // makes the same operation recoverable and excludes an opposing decision.
  const targetUser = await admin.auth().getUser(targetUid);
  const approved = decision === "approve";
  await admin.auth().setCustomUserClaims(targetUid, { ...(targetUser.customClaims || {}), role: approved ? ROLE_EDITOR : ROLE_VIEWER });
  await admin.auth().updateUser(targetUid, { disabled: !approved });
  if (!approved) await admin.auth().revokeRefreshTokens(targetUid);
  const notificationRef = db.collection("notificationOutbox").doc(`editor-activation-${targetUid}`);
  await db.runTransaction(async transaction => {
    const [current, existingMail] = await Promise.all([transaction.get(solicitudRef), transaction.get(notificationRef)]);
    const state = current.data();
    if (state.decision !== decision) throw new HttpsError("aborted", "La decisión cambió. Actualiza la bandeja.");
    transaction.set(db.collection(USERS_PUBLIC_COLLECTION).doc(targetUid), {
      displayName: targetUser.displayName || previous.nombre || "Editor", role: approved ? ROLE_EDITOR : ROLE_VIEWER,
      active: approved, requestStatus: desiredState, updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    transaction.set(solicitudRef, {
      estado: desiredState, decisionStatus: "completed", reviewedBy: state.decisionActor,
      reviewedAt: state.reviewedAt || FieldValue.serverTimestamp(), ...(approved ? {} : { motivo: state.decisionReason }),
    }, { merge: true });
    transaction.set(db.collection("adminAudit").doc(`editor-request-${targetUid}-${decision}`), {
      uid: state.decisionActor, action: `editor.request.${decision}`, details: { uid: targetUid }, createdAt: FieldValue.serverTimestamp(),
    });
    if (approved && !existingMail.exists) {
      const notification = editorMail("editor-activated", targetUser.email);
      if (notification) transaction.set(notificationRef, notification);
    }
  });
  await refreshUserAccess(targetUid);
  return { success: true, status: desiredState, notificationStatus: approved ? "queued" : "not-requested" };
}

exports.aprobarSolicitudEditor = onCall({ cors: allowedOrigins, region }, request => resolveEditorRequest(request, "approve"));
exports.rechazarSolicitudEditor = onCall({ cors: allowedOrigins, region }, request => resolveEditorRequest(request, "reject"));
