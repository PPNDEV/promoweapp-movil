const crypto = require("node:crypto");

const SURVEY_ID = "satisfaccion-v1";
const ANSWER_KEYS = ["usability", "design", "information", "foundInformation"];

function validateAnonymousSurvey(body) {
  const fields = ["action", "surveyId", "installationId", "answers", "captchaToken", "locale"];
  if (!body || typeof body !== "object" || Array.isArray(body)
    || Object.keys(body).some(key => !fields.includes(key))
    || body.surveyId !== SURVEY_ID
    || typeof body.installationId !== "string"
    || !/^[A-Za-z0-9_-]{16,128}$/.test(body.installationId)
    || typeof body.captchaToken !== "string" || body.captchaToken.length > 4096
    || (body.locale !== undefined && !["es", "en", "pt"].includes(body.locale))) {
    return { ok: false, error: "invalid-anonymous-survey" };
  }
  const answers = body.answers;
  if (!answers || typeof answers !== "object" || Array.isArray(answers)
    || Object.keys(answers).length !== ANSWER_KEYS.length
    || Object.keys(answers).some(key => !ANSWER_KEYS.includes(key))
    || ["usability", "design", "information"].some(key =>
      !Number.isInteger(answers[key]) || answers[key] < 1 || answers[key] > 5)
    || !["si", "parcialmente", "no"].includes(answers.foundInformation)) {
    return { ok: false, error: "invalid-anonymous-survey" };
  }
  return { ok: true, surveyId: SURVEY_ID, answers: { ...answers }, locale: body.locale || "es" };
}

function anonymousSurveyKey(surveyId, installationId, secret) {
  if (!secret) return null;
  return crypto.createHmac("sha256", secret)
    .update(`survey-v2:${surveyId}:${installationId}`).digest("hex");
}

function incrementSurveyStats(current, answers) {
  const stats = { schemaVersion: 2, total: Number(current?.total || 0) + 1, questions: {} };
  for (const key of ANSWER_KEYS) {
    const counts = { ...(current?.questions?.[key] || {}) };
    const value = String(answers[key]);
    counts[value] = Number(counts[value] || 0) + 1;
    stats.questions[key] = counts;
  }
  return stats;
}

module.exports = { SURVEY_ID, ANSWER_KEYS, validateAnonymousSurvey, anonymousSurveyKey, incrementSurveyStats };
