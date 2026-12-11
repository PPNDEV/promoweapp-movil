export function isEnabledAdministrator(user) {
  return user?.role === "administrador" && user.active !== false
    && user.disabled !== true && !user.deletedAt && user.emailVerified === true;
}

export function emailVerificationLabel(user) {
  return user?.emailVerified === true ? "Correo verificado"
    : user?.emailVerified === false ? "Correo sin verificar" : "Verificación no disponible";
}
