// Recuperado de adminOwnership-CaqiL92t.js; ver RECOVERY.md.
function e(e) {
  return e?.role === `administrador`;
}
function t(e) {
  return e?.role === `editor`;
}
function n(n, r, i) {
  return i ? (e(r) ? !0 : t(r) ? !n || n.ownerUid === r?.uid : !1) : !1;
}
function r(e, n, r) {
  return Array.isArray(e)
    ? t(n) && r
      ? e.filter((e) => e.ownerUid === n?.uid)
      : e
    : [];
}
function i(e, n) {
  return !t(e) || !n
    ? ``
    : `Rol editor: solo se muestran y gestionan los registros creados por tu usuario.`;
}
export { e as i, i as n, r, n as t };
