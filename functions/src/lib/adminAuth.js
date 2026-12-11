const { HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

const ROLE_ADMIN = "administrador";
const ROLE_EDITOR = "editor";
const ROLE_VIEWER = "visualizador";
const MAX_SESSION_SECONDS = 24 * 60 * 60;

function assertFreshSession(token, nowSeconds = Math.floor(Date.now() / 1000)) {
  const authenticatedAt = Number(token?.auth_time);
  if (!Number.isInteger(authenticatedAt) || authenticatedAt <= 0
    || authenticatedAt > nowSeconds + 300 || nowSeconds - authenticatedAt >= MAX_SESSION_SECONDS) {
    throw new HttpsError("unauthenticated", "La sesión ha caducado. Inicia sesión de nuevo.", { reason: "session-expired" });
  }
}

function normalizeRole(role) {
  if (role === ROLE_ADMIN || role === ROLE_EDITOR || role === ROLE_VIEWER) {
    return role;
  }

  return ROLE_VIEWER;
}

async function verifyRole(db, uid, allowedRoles, token = {}, authService) {
  if (!uid) {
    throw new HttpsError(
      "unauthenticated",
      "El usuario debe estar autenticado.",
    );
  }
  const userDoc = await db.collection("usersPublic").doc(uid).get();
  if (!userDoc.exists) {
    throw new HttpsError("permission-denied", "Usuario no encontrado.");
  }
  const profile = userDoc.data() || {};
  const { role, active } = profile;

  if (active !== true) {
    throw new HttpsError("permission-denied", "Usuario inactivo.");
  }

  if (!allowedRoles.includes(role) || token.role !== role) {
    throw new HttpsError(
      "permission-denied",
      "No tienes los permisos necesarios.",
    );
  }
  assertFreshSession(token);
  const authUser = await (authService || admin.auth()).getUser(uid).catch(() => null);
  if (!authUser || authUser.disabled) {
    throw new HttpsError("permission-denied", "Usuario inactivo.");
  }
  const revokedBefore = Math.floor(Date.parse(authUser.tokensValidAfterTime || "") / 1000);
  if (Number.isFinite(revokedBefore) && Number(token.auth_time || 0) < revokedBefore) {
    throw new HttpsError("unauthenticated", "La sesión ha caducado. Inicia sesión de nuevo.");
  }
  if (role === ROLE_ADMIN && (token.email_verified !== true || authUser.emailVerified !== true)) {
    throw new HttpsError("failed-precondition", "Verifica tu correo electrónico antes de acceder como administrador.");
  }
  return role;
}

module.exports = {
  ROLE_ADMIN,
  ROLE_EDITOR,
  ROLE_VIEWER,
  normalizeRole,
  verifyRole,
  assertFreshSession,
  MAX_SESSION_SECONDS,
};
