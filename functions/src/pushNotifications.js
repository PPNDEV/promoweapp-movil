const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const logger = require("firebase-functions/logger");
const { FieldValue, Timestamp } = require("firebase-admin/firestore");
const { verifyRole, ROLE_ADMIN, ROLE_EDITOR, ROLE_VIEWER } = require("./lib/adminAuth");
const { getAllowedOrigins, getClientIp } = require("./lib/httpUtils");
const { createRateLimiter } = require("./lib/rateLimiter");
const contract = require("./lib/pushContract");
const { isExpoPushToken, tokenDocumentId, normalizeWebSubscription, sanitizeNotificationData, managementToken, matchesSegment } = contract;
const db = admin.firestore();
const { enforceRateLimit } = createRateLimiter({ db, FieldValue, Timestamp });
const hashSecret = defineSecret("IP_HASH_SECRET");
const vapidSecret = defineSecret("WEB_PUSH_PRIVATE_KEY");
const options = { cors: getAllowedOrigins(), region: "us-central1", maxInstances: 10 };
const isDemo = () => process.env.FUNCTIONS_EMULATOR === "true" && process.env.GCLOUD_PROJECT === "demo-promoweapp";

async function activeRole(request) {
  if (!request.auth) return ROLE_VIEWER;
  return verifyRole(db, request.auth.uid, [ROLE_ADMIN, ROLE_EDITOR, ROLE_VIEWER], request.auth.token);
}
function clientId(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{16,128}$/.test(value)) throw new HttpsError("invalid-argument", "Falta el identificador seudónimo de la instalación.");
  return value;
}

exports.registerPushToken = onCall({ ...options, secrets: [hashSecret] }, async request => {
  const role = await activeRole(request);
  const data = request.data || {};
  const provider = data.provider || "expo";
  if (!["expo", "webpush"].includes(provider)) throw new HttpsError("invalid-argument", "Proveedor de avisos no válido.");
  const legacy = provider === "expo" && data.consent === undefined && data.installationId === undefined;
  if (data.consent !== true && (!legacy || process.env.ENFORCE_PUSH_CONSENT === "true")) {
    throw new HttpsError("failed-precondition", "Activa los avisos y acepta el permiso antes de registrarte.");
  }
  const rate = await enforceRateLimit(`push-register:${getClientIp(request.rawRequest)}`, 20, 600000);
  if (!rate.allowed) throw new HttpsError("resource-exhausted", "Espera unos minutos antes de registrar otro dispositivo.");
  let subscription, token, identifier;
  if (provider === "webpush") { subscription = normalizeWebSubscription(data.subscription); identifier = subscription.endpoint; }
  else {
    token = data.token;
    if (!isExpoPushToken(token)) throw new HttpsError("invalid-argument", "Expo Push Token no válido.");
    identifier = token;
  }
  const installation = legacy ? `legacy_${tokenDocumentId(identifier)}` : clientId(data.installationId);
  const manageToken = managementToken(identifier, installation, process.env.IP_HASH_SECRET || hashSecret.value());
  const manageTokenHash = tokenDocumentId(manageToken);
  const id = tokenDocumentId(identifier);
  const ref = db.collection("pushTokens").doc(id);
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const previous = snapshot.data();
    const sameOwner = request.auth?.uid && previous?.uid === request.auth.uid;
    if (snapshot.exists && !sameOwner && previous.manageTokenHash && previous.manageTokenHash !== manageTokenHash) {
      throw new HttpsError("permission-denied", "La suscripción pertenece a otra instalación.");
    }
    transaction.set(ref, {
      provider, ...(provider === "webpush" ? { subscription } : { token }),
      uid: request.auth?.uid || null, role, consent: data.consent === true,
      consentSource: legacy ? "legacy-client" : "explicit", manageTokenHash,
      platform: ["web", "android", "ios"].includes(data.platform) ? data.platform : provider === "webpush" ? "web" : "unknown",
      locale: ["es", "en", "pt"].includes(data.locale) ? data.locale : "es", active: true,
      createdAt: previous?.createdAt || FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
  });
  return { success: true, subscriptionId: id, manageToken, ...(legacy ? { consentUpgradeRequired: true } : {}) };
});

exports.unregisterPushToken = onCall(options, async request => {
  const data = request.data || {};
  let id = data.subscriptionId;
  if (!id && isExpoPushToken(data.token)) id = tokenDocumentId(data.token);
  if (typeof id !== "string" || !/^[a-f0-9]{64}$/.test(id)) throw new HttpsError("invalid-argument", "La suscripción no es válida.");
  const ref = db.collection("pushTokens").doc(id);
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists) return;
    const current = snapshot.data();
    const sameOwner = request.auth?.uid && request.auth.uid === current.uid;
    const managementProof = typeof data.manageToken === "string" && current.manageTokenHash === tokenDocumentId(data.manageToken);
    const legacyProof = current.consentSource === "legacy-client" && !current.uid && data.token === current.token;
    if (!sameOwner && !managementProof && !legacyProof) throw new HttpsError("permission-denied", "No puedes retirar los avisos de otro usuario.");
    transaction.update(ref, { active: false, disabledReason: "user-opt-out", updatedAt: FieldValue.serverTimestamp() });
  });
  return { success: true };
});

async function providerSend(entry, title, body, data) {
  if (isDemo()) return { status: "simulated", code: "demo-transport" };
  if (entry.provider === "webpush") {
    const privateKey = process.env.WEB_PUSH_PRIVATE_KEY || vapidSecret.value();
    const publicKey = process.env.WEB_PUSH_PUBLIC_KEY;
    if (!privateKey || !publicKey || !process.env.WEB_PUSH_SUBJECT) return { status: "error", code: "webpush-not-configured" };
    const webpush = require("web-push");
    await webpush.sendNotification(entry.subscription, JSON.stringify({ title, body, data }), {
      vapidDetails: { subject: process.env.WEB_PUSH_SUBJECT, publicKey, privateKey }, TTL: 300, timeout: 10000,
    });
    return { status: "accepted", code: "webpush-provider-accepted" };
  }
  const response = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST", signal: AbortSignal.timeout(15000),
    headers: { Accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({ to: entry.token, sound: "default", title, body, data }),
  });
  const result = await response.json();
  const ticket = Array.isArray(result.data) ? result.data[0] : result.data;
  if (response.ok && ticket?.status === "ok") return { status: "accepted", ticketId: ticket.id || null, code: "expo-provider-accepted" };
  return { status: "error", code: ticket?.details?.error === "DeviceNotRegistered" ? "expired-subscription" : "expo-provider-rejected" };
}

exports.adminSendPushNotification = onCall({ ...options, maxInstances: 5, timeoutSeconds: 120, secrets: [vapidSecret] }, async request => {
  await verifyRole(db, request.auth?.uid, [ROLE_ADMIN], request.auth?.token);
  const input = request.data || {};
  if (typeof input.title !== "string" || !input.title.trim() || input.title.length > 100
    || typeof input.body !== "string" || !input.body.trim() || input.body.length > 500) {
    throw new HttpsError("invalid-argument", "Escribe un título y un mensaje dentro de los límites.");
  }
  const title = input.title.trim(), body = input.body.trim(), data = sanitizeNotificationData(input.data);
  const segment = input.segment || "todos";
  if (!["turistas", "editores", "todos"].includes(segment)) throw new HttpsError("invalid-argument", "Segmento no válido.");
  const campaignId = input.campaignId || db.collection("pushCampaigns").doc().id;
  if (typeof campaignId !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(campaignId)) throw new HttpsError("invalid-argument", "Identificador de campaña no válido.");
  const ref = db.collection("pushCampaigns").doc(campaignId);
  const digest = tokenDocumentId(JSON.stringify({ title, body, data, segment }));
  const previous = await db.runTransaction(async transaction => {
    const snap = await transaction.get(ref);
    if (snap.exists) {
      const existing = snap.data();
      if (existing.digest !== digest) throw new HttpsError("already-exists", "El identificador ya corresponde a otra campaña.");
      if (["completed", "partial", "simulated"].includes(existing.status)) return existing;
      throw new HttpsError("failed-precondition", "La campaña ya se está procesando o requiere revisión. Consulta su resultado antes de repetirla.");
    }
    transaction.set(ref, { title, body, data, segment, digest, status: "sending", createdByUid: request.auth.uid, createdAt: FieldValue.serverTimestamp() });
    transaction.set(db.collection("adminAudit").doc(`push-${campaignId}`), { uid: request.auth.uid, action: "push.campaign.create", details: { campaignId, segment }, createdAt: FieldValue.serverTimestamp() });
    return null;
  });
  if (previous) return { success: true, campaignId, total: previous.total, accepted: previous.accepted, rejected: previous.rejected, simulated: previous.simulated, status: previous.status, replay: true };
  let accepted = 0, rejected = 0, simulated = 0, total = 0;
  const started = Date.now();
  try {
    const tokens = await db.collection("pushTokens").where("active", "==", true).get();
    const roles = new Map();
    for (const tokenDoc of tokens.docs) {
      const entry = tokenDoc.data();
      let role = ROLE_VIEWER;
      if (entry.uid) {
        if (!roles.has(entry.uid)) {
          const [profile, user] = await Promise.all([db.collection("usersPublic").doc(entry.uid).get(), admin.auth().getUser(entry.uid).catch(() => null)]);
          roles.set(entry.uid, profile.exists && profile.data().active === true && user && !user.disabled ? profile.data().role : null);
        }
        role = roles.get(entry.uid);
        if (!role) continue;
      }
      if (!matchesSegment(role, segment)) continue;
      total++;
      let outcome;
      try { outcome = await providerSend(entry, title, body, data); }
      catch (error) { outcome = { status: "error", code: [404, 410].includes(error.statusCode) ? "expired-subscription" : "provider-unavailable" }; }
      if (outcome.status === "accepted") accepted++;
      else if (outcome.status === "simulated") simulated++;
      else rejected++;
      await ref.collection("deliveries").doc(tokenDoc.id).set({ provider: entry.provider || "expo", ...outcome, updatedAt: FieldValue.serverTimestamp() });
      if (outcome.code === "expired-subscription") await tokenDoc.ref.update({ active: false, disabledReason: "provider-expired", updatedAt: FieldValue.serverTimestamp() });
    }
    const status = isDemo() ? "simulated" : rejected ? "partial" : "completed";
    await ref.update({ status, total, accepted, rejected, simulated, providerDurationMs: Date.now() - started, completedAt: FieldValue.serverTimestamp() });
    logger.info("push campaign processed", { campaignId, code: status, total, accepted, rejected, simulated });
    return { success: true, campaignId, status, total, accepted, rejected, simulated, deliveryConfirmed: false };
  } catch {
    await ref.update({ status: "failed", total, accepted, rejected, simulated, errorCode: "campaign-processing-failed" });
    logger.error("push campaign failed", { campaignId, code: "campaign-processing-failed" });
    throw new HttpsError("unavailable", "La campaña requiere revisión antes de volver a enviarla.", { campaignId });
  }
});

module.exports.isExpoPushToken = isExpoPushToken;
module.exports.sanitizeNotificationData = sanitizeNotificationData;
module.exports.tokenDocumentId = tokenDocumentId;
