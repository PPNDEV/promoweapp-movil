const { HttpsError } = require("firebase-functions/v2/https");

const STATES = new Set(["pendiente", "aprobada", "rechazada"]);

async function moderateReview({ db, FieldValue, id, estado, reason, expectedEstado, actorUid }) {
  if (!STATES.has(estado) || (expectedEstado != null && !STATES.has(expectedEstado))) {
    throw new HttpsError("invalid-argument", "Estado de reseña inválido.");
  }
  const cleanReason = typeof reason === "string" ? reason.trim() : "";
  if (estado === "rechazada" && (!cleanReason || cleanReason.length > 500)) {
    throw new HttpsError("invalid-argument", "Indica un motivo de rechazo de hasta 500 caracteres.");
  }
  const reviewRef = db.collection("resenas_turisticas").doc(id);
  const privateRef = db.collection("reviewModeration").doc(id);
  const auditRef = db.collection("adminAudit").doc();
  return db.runTransaction(async transaction => {
    const [snapshot, moderation] = await Promise.all([transaction.get(reviewRef), transaction.get(privateRef)]);
    if (!snapshot.exists) throw new HttpsError("not-found", "La reseña no existe.");
    const previous = snapshot.data().estado || "pendiente";
    if (previous === estado) return { success: true, estado, replayed: true };
    if ((expectedEstado != null && expectedEstado !== previous)
      || (expectedEstado == null && previous !== "pendiente")) {
      throw new HttpsError("aborted", "Otra persona ya revisó la reseña. Actualiza la bandeja.", { reason: "review-state-conflict", estado: previous });
    }
    const revision = Number(moderation.exists ? moderation.data().revision || 0 : 0) + 1;
    transaction.update(reviewRef, { estado });
    transaction.set(privateRef, {
      estado, reason: estado === "rechazada" ? cleanReason : "", reviewedByUid: actorUid,
      reviewedAt: FieldValue.serverTimestamp(), revision,
    });
    transaction.set(auditRef, {
      uid: actorUid, action: "review.status", details: { id, estado, previous, revision },
      createdAt: FieldValue.serverTimestamp(),
    });
    return { success: true, estado, replayed: false };
  });
}

module.exports = { moderateReview };
