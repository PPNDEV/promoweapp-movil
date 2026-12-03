const crypto = require("node:crypto");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const { ROLE_ADMIN, verifyRole } = require("./lib/adminAuth");

const db = admin.firestore();
const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const MAX_BATCH_SIZE = 100;
const MAX_DATA_BYTES = 4096;

function normalizePushToken(token) {
  return String(token || "").trim();
}

function isExpoPushToken(token) {
  return /^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$/.test(
    normalizePushToken(token),
  );
}

function tokenDocumentId(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function sanitizePlatform(platform) {
  const normalized = String(platform || "unknown").toLowerCase();
  return ["android", "ios", "web"].includes(normalized)
    ? normalized
    : "unknown";
}

function sanitizeNotificationData(value) {
  if (value == null) return {};
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new HttpsError("invalid-argument", "Los datos de destino son inválidos.");
  }

  let encoded;
  try {
    encoded = JSON.stringify(value);
  } catch {
    throw new HttpsError("invalid-argument", "Los datos no son serializables.");
  }

  if (Buffer.byteLength(encoded, "utf8") > MAX_DATA_BYTES) {
    throw new HttpsError(
      "invalid-argument",
      "Los datos de la notificación superan 4 KB.",
    );
  }
  return JSON.parse(encoded);
}

async function assertActiveUser(uid) {
  if (!uid) {
    throw new HttpsError("unauthenticated", "Debes iniciar sesión.");
  }
  const profile = await db.collection("usersPublic").doc(uid).get();
  if (!profile.exists || profile.data()?.active !== true) {
    throw new HttpsError("permission-denied", "El usuario no está activo.");
  }
}

function chunks(items, size = MAX_BATCH_SIZE) {
  const result = [];
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }
  return result;
}

async function sendExpoBatch(messages) {
  const response = await fetch(EXPO_PUSH_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-Encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(messages),
  });

  const responseBody = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = responseBody?.errors?.[0]?.message || response.statusText;
    throw new Error(`Expo Push Service respondió ${response.status}: ${detail}`);
  }
  if (!Array.isArray(responseBody.data)) {
    throw new Error("Expo Push Service devolvió una respuesta inválida.");
  }
  return responseBody.data;
}

exports.registerPushToken = onCall(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const uid = request.auth?.uid;
    if (uid) await assertActiveUser(uid);

    const token = normalizePushToken(request.data?.token);
    if (!isExpoPushToken(token)) {
      throw new HttpsError("invalid-argument", "Expo Push Token inválido.");
    }

    const tokenRef = db.collection("pushTokens").doc(tokenDocumentId(token));
    await tokenRef.set(
      {
        token,
        uid: uid || null,
        platform: sanitizePlatform(request.data?.platform),
        locale: String(request.data?.locale || "es").slice(0, 12),
        appVersion: String(request.data?.appVersion || "").slice(0, 40),
        active: true,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    return { success: true };
  },
);

exports.unregisterPushToken = onCall(
  { region: "us-central1", maxInstances: 10 },
  async (request) => {
    const uid = request.auth?.uid;
    const token = normalizePushToken(request.data?.token);
    if (!isExpoPushToken(token)) {
      throw new HttpsError("invalid-argument", "Expo Push Token inválido.");
    }

    const tokenRef = db.collection("pushTokens").doc(tokenDocumentId(token));
    const snapshot = await tokenRef.get();
    const ownerUid = snapshot.data()?.uid;
    if (snapshot.exists && ownerUid && ownerUid !== uid) {
      throw new HttpsError(
        "permission-denied",
        "No puedes desregistrar el token de otro usuario.",
      );
    }

    await tokenRef.set(
      {
        active: false,
        disabledReason: "user-opt-out",
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    return { success: true };
  },
);

exports.adminSendPushNotification = onCall(
  { region: "us-central1", maxInstances: 5, timeoutSeconds: 120 },
  async (request) => {
    await verifyRole(db, request.auth?.uid, [ROLE_ADMIN]);

    const title = String(request.data?.title || "").trim().slice(0, 100);
    const body = String(request.data?.body || "").trim().slice(0, 500);
    const data = sanitizeNotificationData(request.data?.data);
    if (!title || !body) {
      throw new HttpsError(
        "invalid-argument",
        "El título y el mensaje son obligatorios.",
      );
    }

    const campaignRef = db.collection("pushCampaigns").doc();
    await campaignRef.set({
      title,
      body,
      data,
      status: "sending",
      createdByUid: request.auth.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    try {
      const tokenSnapshot = await db
        .collection("pushTokens")
        .where("active", "==", true)
        .get();
      const tokenDocs = tokenSnapshot.docs.filter((entry) =>
        isExpoPushToken(entry.data()?.token),
      );

      let accepted = 0;
      let rejected = tokenSnapshot.size - tokenDocs.length;
      const tickets = [];
      const disabledUpdates = [];

      for (const batch of chunks(tokenDocs)) {
        const messages = batch.map((entry) => ({
          to: entry.data().token,
          sound: "default",
          title,
          body,
          data,
        }));
        const batchTickets = await sendExpoBatch(messages);

        batchTickets.forEach((ticket, index) => {
          const tokenDoc = batch[index];
          const result = {
            tokenId: tokenDoc.id,
            status: ticket?.status || "error",
            ticketId: ticket?.id || null,
            error: ticket?.details?.error || ticket?.message || null,
          };
          tickets.push(result);
          if (ticket?.status === "ok") {
            accepted += 1;
          } else {
            rejected += 1;
            if (ticket?.details?.error === "DeviceNotRegistered") {
              disabledUpdates.push(
                tokenDoc.ref.set(
                  {
                    active: false,
                    disabledReason: "DeviceNotRegistered",
                    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                  },
                  { merge: true },
                ),
              );
            }
          }
        });
      }

      await Promise.all(disabledUpdates);
      await campaignRef.update({
        status: "completed",
        total: tokenSnapshot.size,
        accepted,
        rejected,
        tickets,
        completedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return {
        success: true,
        campaignId: campaignRef.id,
        total: tokenSnapshot.size,
        accepted,
        rejected,
      };
    } catch (error) {
      logger.error("No se pudo enviar la campaña push", error);
      await campaignRef.update({
        status: "failed",
        error: String(error?.message || error).slice(0, 1000),
        completedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      throw new HttpsError(
        "unavailable",
        "No se pudo completar el envío con Expo Push Service.",
      );
    }
  },
);

module.exports.isExpoPushToken = isExpoPushToken;
module.exports.sanitizeNotificationData = sanitizeNotificationData;
module.exports.tokenDocumentId = tokenDocumentId;
