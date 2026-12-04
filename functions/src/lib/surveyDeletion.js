const { HttpsError } = require("firebase-functions/v2/https");
const { ANSWER_KEYS } = require("./anonymousSurvey");

async function deleteSurveyRecord({ db, FieldValue, id, actorUid }) {
  const responseRef = db.collection("encuestas_satisfaccion").doc(id);
  const auditRef = db.collection("adminAudit").doc();
  return db.runTransaction(async transaction => {
    const response = await transaction.get(responseRef);
    if (!response.exists) return { success: true, replayed: true };
    const data = response.data();
    if (data.schemaVersion === 2) {
      if (typeof data.surveyId !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(data.surveyId)) {
        throw new HttpsError("failed-precondition", "La respuesta necesita revisión técnica antes de eliminarse.");
      }
      const statsRef = db.collection("surveyStatistics").doc(data.surveyId);
      const snapshot = await transaction.get(statsRef);
      const previous = snapshot.exists ? snapshot.data() : {};
      const questions = {};
      if (!Number.isInteger(previous.total) || previous.total < 1) {
        throw new HttpsError("failed-precondition", "Repara las estadísticas de la encuesta antes de eliminar una respuesta.");
      }
      for (const key of ANSWER_KEYS) {
        const value = String(data.answers?.[key]);
        const counts = { ...(previous.questions?.[key] || {}) };
        if (!Number.isInteger(counts[value]) || counts[value] < 1) {
          throw new HttpsError("failed-precondition", "Los contadores no coinciden con la respuesta. Requieren revisión técnica.");
        }
        counts[value] -= 1;
        questions[key] = counts;
      }
      transaction.update(statsRef, { total: previous.total - 1, questions, updatedAt: FieldValue.serverTimestamp() });
    }
    transaction.delete(responseRef);
    transaction.set(auditRef, {
      uid: actorUid, action: "survey.delete", details: { id, anonymous: data.schemaVersion === 2 },
      createdAt: FieldValue.serverTimestamp(),
    });
    // surveyDedup intentionally survives deletion. Removing a response is not
    // permission for the same installation to answer the same survey again.
    return { success: true, replayed: false };
  });
}

module.exports = { deleteSurveyRecord };
