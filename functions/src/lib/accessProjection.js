const admin = require("firebase-admin");
const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { getRtdb } = require("./rtdb");

// RTDB rules cannot read a Firestore profile. This server-owned projection is
// deliberately deny-by-default and is refreshed from current state, not an old
// trigger payload, so redelivered events cannot resurrect removed access.
async function refreshUserAccess(uid) {
  const profileSnapshot = await admin.firestore().doc(`usersPublic/${uid}`).get();
  const profile = profileSnapshot.exists ? profileSnapshot.data() : {};
  let user;
  try { user = await admin.auth().getUser(uid); }
  catch (error) { if (error.code !== "auth/user-not-found") throw error; }
  const validAfter = Math.floor(Date.parse(user?.tokensValidAfterTime || "1970-01-01T00:00:00Z") / 1000) || 0;
  const access = {
    active: profile.active === true && !!user && !user.disabled,
    role: ["administrador", "editor", "visualizador"].includes(profile.role) ? profile.role : "visualizador",
    emailVerified: user?.emailVerified === true,
    validAfter,
    sourceVersion: timestampVersion(profileSnapshot.updateTime || profileSnapshot.readTime),
  };
  await getRtdb(admin).ref(`accessByUid/${uid}`).transaction(current => mergeAccessProjection(current, access));
  return access;
}

function timestampVersion(value) {
  return `${String(value?.seconds || 0).padStart(12, "0")}.${String(value?.nanoseconds || 0).padStart(9, "0")}`;
}

function mergeAccessProjection(current, incoming) {
  if (String(current?.sourceVersion || "") > incoming.sourceVersion) return undefined;
  if (current?.sourceVersion === incoming.sourceVersion && current.active === false && incoming.active === true) return undefined;
  return { ...incoming, validAfter: Math.max(Number(current?.validAfter || 0), incoming.validAfter) };
}

const syncUserAccessProjection = onDocumentWritten({
  document: "usersPublic/{uid}", region: "us-central1", retry: true,
}, async event => { await refreshUserAccess(event.params.uid); });

module.exports = { refreshUserAccess, syncUserAccessProjection, mergeAccessProjection, timestampVersion };
