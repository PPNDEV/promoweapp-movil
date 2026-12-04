const crypto = require("crypto");
const { verifyCaptcha } = require("../lib/captcha");
const { validateAnonymousSurvey, anonymousSurveyKey, incrementSurveyStats } = require("../lib/anonymousSurvey");

const SURVEY_COLLECTION = "encuestas_satisfaccion";
const CONTACT_COLLECTION = "surveyContacts";
const REGISTERED_STATUSES = new Set(["registrada", "verificada"]);
const VALID_VISITOR_TYPES = new Set(["nacional", "extranjero"]);
const VALID_FOUND_INFORMATION = new Set(["si", "parcialmente", "no"]);
const VALID_ACTIONS = new Set([
  "legacy_submit",
  "submit",
  "submit_anonymous",
  "send_otp",
  "verify_otp",
]);

function normalizePhone(value) {
  return String(value || "")
    .trim()
    .replace(/[^\d+]/g, "")
    .replace(/(?!^)\+/g, "");
}

function isValidPhone(value) {
  return /^\+?\d{7,15}$/.test(value);
}

function normalizeCedula(value) {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[\s.-]/g, "");
}

function isValidCedula(cedula, visitorType) {
  if (visitorType === "nacional") {
    return /^\d{10}$/.test(cedula);
  }
  return /^[A-Z0-9]{5,20}$/.test(cedula);
}

function buildHash(value, secret) {
  const normalized = String(value || "").trim();
  const key = String(secret || "").trim();

  if (!normalized) {
    return { hash: null, algo: null };
  }

  if (key) {
    return {
      hash: crypto.createHmac("sha256", key).update(normalized).digest("hex"),
      algo: "hmac-sha256",
    };
  }

  return { hash: null, algo: null };
}

function createSurveyHandler({
  db,
  FieldValue,
  logger,
  enforceRateLimit,
  rateWindowMs,
  rateLimit,
  httpUtils,
  allowedOrigins,
  captcha,
  anonymousCaptcha,
  ipHashSecret,
  verifyCaptchaFn = verifyCaptcha,
}) {
  const {
    getClientIp,
    getRequestId,
    isJsonRequest,
    isOriginAllowed,
    normalizeText,
    hashValue,
    isValidEmail,
  } = httpUtils;

  function normalizeSurveyPayload(body = {}) {
    if (!httpUtils.hasValidTextFields(body, {
      cedula: 30, nombre: 120, country: 80, province: 80, city: 80,
      visitor_type: 20, found_information: 20, comment: 700,
      email: 160, phone: 40, session_id: 80,
    }) || ["usability_rating", "design_rating", "information_rating"].some(
      (field) => !["number", "string"].includes(typeof body[field]),
    )) return { ok: false, error: "invalid-survey" };
    const cedula = normalizeCedula(normalizeText(body.cedula, 30));
    const nombre = normalizeText(body.nombre, 120);
    const country = normalizeText(body.country, 80);
    const province = normalizeText(body.province || body.city, 80);
    const visitorType = normalizeText(body.visitor_type, 20);
    const usabilityRating = Number(body.usability_rating);
    const designRating = Number(body.design_rating);
    const informationRating = Number(body.information_rating);
    const foundInformation = normalizeText(body.found_information, 20);
    const comment = normalizeText(body.comment, 700);
    const email = normalizeText(body.email, 160).toLowerCase();
    const phone = normalizePhone(normalizeText(body.phone, 40));
    const sessionId = normalizeText(body.session_id, 80);

    const ratings = [usabilityRating, designRating, informationRating];
    const hasInvalidRating = ratings.some(
      (rating) => !Number.isInteger(rating) || rating < 1 || rating > 5,
    );

    if (
      !nombre ||
      !country ||
      !province ||
      !VALID_VISITOR_TYPES.has(visitorType) ||
      hasInvalidRating ||
      !VALID_FOUND_INFORMATION.has(foundInformation)
    ) {
      return { ok: false, error: "invalid-survey" };
    }

    if (!isValidCedula(cedula, visitorType)) {
      return { ok: false, error: "invalid-cedula" };
    }

    if (
      (email && !isValidEmail(email)) ||
      (phone && !isValidPhone(phone))
    ) {
      return { ok: false, error: "invalid-contact" };
    }

    return {
      ok: true,
      survey: {
        session_id: sessionId,
        nombre,
        country,
        province,
        visitor_type: visitorType,
        usability_rating: usabilityRating,
        design_rating: designRating,
        information_rating: informationRating,
        found_information: foundInformation,
        comment,
        email,
        phone,
      },
      cedula,
    };
  }

  async function handleDirectSubmit({ request, response, requestId }) {
    const payload = normalizeSurveyPayload(request.body);
    if (!payload.ok) {
      response.status(400).json({ ok: false, error: payload.error });
      return;
    }

    const contactHash = buildHash(`cedula:${payload.cedula}`, ipHashSecret);

    if (!contactHash.hash) {
      response.status(503).json({ ok: false, error: "survey-not-configured" });
      return;
    }

    const contactRef = db.collection(CONTACT_COLLECTION).doc(contactHash.hash);

    try {
      const result = await db.runTransaction(async (transaction) => {
        const contactSnapshot = await transaction.get(contactRef);
        if (
          contactSnapshot.exists &&
          REGISTERED_STATUSES.has(contactSnapshot.data()?.status)
        ) {
          return {
            status: 409,
            body: {
              ok: false,
              status: "duplicada",
              state: "duplicada",
              error: "duplicate-response",
            },
          };
        }

        const responseRef = db.collection(SURVEY_COLLECTION).doc();
        const surveyResponse = {
          session_id: payload.survey.session_id || "",
          nombre: payload.survey.nombre,
          country: payload.survey.country,
          province: payload.survey.province,
          visitor_type: payload.survey.visitor_type,
          usability_rating: payload.survey.usability_rating,
          design_rating: payload.survey.design_rating,
          information_rating: payload.survey.information_rating,
          found_information: payload.survey.found_information,
          comment: payload.survey.comment || "",
          email: payload.survey.email || "",
          phone: payload.survey.phone || "",
          contact_hash: contactHash.hash,
          contact_hash_algo: contactHash.algo,
          otp_verified: false,
          status: "registrada",
          created_at: FieldValue.serverTimestamp(),
          fecha: FieldValue.serverTimestamp(),
          requestId,
          puntuacion: Math.round(
            (Number(payload.survey.usability_rating) +
              Number(payload.survey.design_rating) +
              Number(payload.survey.information_rating)) /
              3,
          ),
          comentarios: payload.survey.comment || "",
        };

        transaction.set(responseRef, surveyResponse);
        transaction.set(
          contactRef,
          {
            contact_hash: contactHash.hash,
            contact_hash_algo: contactHash.algo,
            verification_method: "cedula_declarada",
            status: "registrada",
            response_id: responseRef.id,
            verified_at: FieldValue.serverTimestamp(),
            updated_at: FieldValue.serverTimestamp(),
          },
          { merge: true },
        );

        return {
          status: 200,
          body: { ok: true, status: "registrada", state: "registrada" },
        };
      });

      logger.info("survey stored direct", { requestId });
      response.status(result.status).json(result.body);
    } catch (error) {
      logger.error("submitSurveyDirect error", { code: "survey-write-failed", requestId });
      response.status(500).json({ ok: false, error: "internal" });
    }
  }

  async function handleAnonymousSubmit({ request, response, requestId }) {
    const payload = validateAnonymousSurvey(request.body);
    if (!payload.ok) return response.status(400).json({ ok: false, error: payload.error, requestId });
    const dedupId = anonymousSurveyKey(payload.surveyId, request.body.installationId, ipHashSecret);
    if (!dedupId) return response.status(503).json({ ok: false, error: "survey-not-configured", requestId });
    const dedupRef = db.collection("surveyDedup").doc(dedupId);
    const statsRef = db.collection("surveyStatistics").doc(payload.surveyId);
    const responseRef = db.collection(SURVEY_COLLECTION).doc();
    try {
      const result = await db.runTransaction(async transaction => {
        const dedup = await transaction.get(dedupRef);
        if (dedup.exists) return { duplicate: true };
        const stats = await transaction.get(statsRef);
        transaction.set(responseRef, {
          schemaVersion: 2, surveyId: payload.surveyId, answers: payload.answers,
          locale: payload.locale, status: "registrada",
          usability_rating: payload.answers.usability, design_rating: payload.answers.design,
          information_rating: payload.answers.information, found_information: payload.answers.foundInformation,
          puntuacion: Math.round((payload.answers.usability + payload.answers.design + payload.answers.information) / 3),
          created_at: FieldValue.serverTimestamp(), fecha: FieldValue.serverTimestamp(), requestId,
        });
        transaction.set(dedupRef, { surveyId: payload.surveyId, responseId: responseRef.id, createdAt: FieldValue.serverTimestamp() });
        transaction.set(statsRef, { ...incrementSurveyStats(stats.exists ? stats.data() : {}, payload.answers),
          surveyId: payload.surveyId, updatedAt: FieldValue.serverTimestamp() });
        return { duplicate: false };
      });
      if (result.duplicate) return response.status(409).json({ ok: false, error: "duplicate-response", status: "duplicada", requestId });
      logger.info("survey stored anonymous", { requestId, code: "survey-stored", surveyId: payload.surveyId });
      return response.status(200).json({ ok: true, status: "registrada", state: "registrada", surveyId: payload.surveyId, responseId: responseRef.id, requestId });
    } catch {
      logger.error("anonymous survey failed", { requestId, code: "survey-write-failed" });
      return response.status(500).json({ ok: false, error: "internal", requestId });
    }
  }

  return async (request, response) => {
    if (request.method === "OPTIONS") {
      response.status(204).send("");
      return;
    }

    if (request.method !== "POST") {
      response.status(405).json({ ok: false, error: "method-not-allowed" });
      return;
    }

    const requestId = getRequestId(request);
    response.set("x-request-id", requestId);

    if (!isJsonRequest(request)) {
      response
        .status(415)
        .json({ ok: false, error: "unsupported-media-type" });
      return;
    }

    const origin = String(request.get("origin") || "");
    if (!isOriginAllowed(origin, allowedOrigins)) {
      logger.warn("survey origin blocked", { code: "origin-not-allowed", requestId });
      response.status(403).json({ ok: false, error: "origin-not-allowed" });
      return;
    }

    const ip = getClientIp(request);
    const rateCheck = await enforceRateLimit(
      `survey:${ip}`,
      rateLimit,
      rateWindowMs,
    );
    if (!rateCheck.allowed) {
      logger.warn("survey rate limited", { requestId });
      response.status(429).json({ ok: false, error: "rate-limited" });
      return;
    }

    const action = normalizeText(request.body?.action, 40) || "legacy_submit";
    const puntuacion = Number(request.body?.puntuacion);
    const comentarios = normalizeText(request.body?.comentarios, 1000);
    const captchaToken = normalizeText(request.body?.captchaToken, 4096);

    if (!httpUtils.hasValidTextFields(request.body, {
      action: 40, comentarios: 1000, captchaToken: 4096,
    })) {
      response.status(400).json({ ok: false, error: "invalid-payload" });
      return;
    }

    if (!VALID_ACTIONS.has(action)) {
      response.status(400).json({ ok: false, error: "invalid-action" });
      return;
    }

    if (
      action === "legacy_submit" &&
      (!["number", "string"].includes(typeof request.body?.puntuacion)
        || !Number.isInteger(puntuacion) || puntuacion < 1 || puntuacion > 5)
    ) {
      response.status(400).json({ ok: false, error: "invalid-score" });
      return;
    }

    if (action === "send_otp" || action === "verify_otp") {
      response.status(503).json({ ok: false, error: "otp-not-configured" });
      return;
    }

    const activeCaptcha = action === "submit_anonymous" ? anonymousCaptcha : captcha;
    // The new privacy contract requires a scored challenge. Legacy forms retain
    // their existing provider; the demo-only provider cannot run in production.
    if (action === "submit_anonymous" && !["recaptchav3", "emulator"].includes(activeCaptcha?.provider)) {
      return response.status(503).json({ ok: false, error: "survey-antibot-not-configured", requestId });
    }
    const captchaSecret = activeCaptcha?.secret;
    if (!captchaSecret) {
      response.status(503).json({ ok: false, error: "configuration-error" });
      return;
    }
    if (captchaSecret) {
      if (!captchaToken) {
        response.status(400).json({ ok: false, error: "captcha-required" });
        return;
      } else {
        const captchaResult = await verifyCaptchaFn({
          token: captchaToken,
          secret: captchaSecret,
          provider: activeCaptcha?.provider,
          expectedAction: action === "submit_anonymous" ? "survey_submit" : undefined,
          allowedHostnames: activeCaptcha?.allowedHostnames,
          minimumScore: 0.5,
          remoteip: ip,
          logger,
        });
        if (!captchaResult.ok) {
          logger.warn("survey captcha failed", {
            requestId,
            reason: captchaResult.error,
          });
          response.status(400).json({ ok: false, error: "captcha-failed" });
          return;
        }
      }
    }

    if (action === "submit_anonymous") {
      await handleAnonymousSubmit({ request, response, requestId });
      return;
    }
    if (action === "submit") {
      await handleDirectSubmit({ request, response, requestId });
      return;
    }

    try {
      const ipHash = hashValue(ip, ipHashSecret);
      await db.collection(SURVEY_COLLECTION).add({
        puntuacion,
        comentarios,
        fecha: FieldValue.serverTimestamp(),
        ipHash: ipHash.hash,
        ipHashAlgo: ipHash.algo,
        requestId,
      });

      logger.info("survey stored", { requestId });
      response.status(200).json({ ok: true });
    } catch (error) {
      logger.error("submitSurvey error", { code: "survey-write-failed", requestId });
      response.status(500).json({ ok: false, error: "internal" });
    }
  };
}

module.exports = {
  createSurveyHandler,
};
