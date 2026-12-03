const { HttpsError } = require("firebase-functions/v2/https");
const { ROLE_ADMIN, ROLE_EDITOR, ROLE_VIEWER } = require("./adminAuth");

function assertDocumentId(value, label = "ID") {
  if (typeof value !== "string" || !value || value.length > 128
    || value !== value.trim() || /[\/\x00-\x1f\x7f]/.test(value)
    || value === "." || value === "..") {
    throw new HttpsError("invalid-argument", `${label} inválido.`);
  }
  return value;
}

function assertRole(role) {
  if (![ROLE_ADMIN, ROLE_EDITOR, ROLE_VIEWER].includes(role)) {
    throw new HttpsError("invalid-argument", "Rol de usuario inválido.");
  }
  return role;
}

function assertNewUserCredentials({ email, password, displayName }) {
  if (typeof email !== "string" || email.length > 200
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    || typeof displayName !== "string" || !displayName.trim()
    || displayName.length > 120) {
    throw new HttpsError("invalid-argument", "Nombre o correo de usuario inválido.");
  }
  if (typeof password !== "string" || password.length < 12 || password.length > 128
    || /^(.)\1+$/.test(password)
    || /^(?:1234567890|password|contrase(?:ñ|n)a|administrador|qwerty)[\d!._-]*$/i.test(password)) {
    throw new HttpsError("invalid-argument", "Usa una contraseña única de 12 a 128 caracteres; evita contraseñas comunes.");
  }
}

module.exports = { assertDocumentId, assertRole, assertNewUserCredentials };
