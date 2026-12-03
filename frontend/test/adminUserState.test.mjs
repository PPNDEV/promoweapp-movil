import test from "node:test";
import assert from "node:assert/strict";
import { isEnabledAdministrator, emailVerificationLabel } from "../src/lib/adminUserState.js";

test("administrador habilitado requiere correo verificado y cuenta activa", () => {
  const user = { role: "administrador", active: true, emailVerified: true };
  assert.equal(isEnabledAdministrator(user), true);
  for (const patch of [{ emailVerified: false }, { emailVerified: undefined }, { active: false }, { disabled: true }, { deletedAt: 1 }, { role: "editor" }]) {
    assert.equal(isEnabledAdministrator({ ...user, ...patch }), false);
  }
});

test("estado desconocido no se presenta como correo verificado", () => {
  assert.equal(emailVerificationLabel({}), "Verificación no disponible");
  assert.equal(emailVerificationLabel({ emailVerified: false }), "Correo sin verificar");
  assert.equal(emailVerificationLabel({ emailVerified: true }), "Correo verificado");
});
