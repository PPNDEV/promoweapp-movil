function isValidCedula(value) {
  const cedula = String(value || "").replace(/\D/g, "");
  if (!/^\d{10}$/.test(cedula)) return false;
  const province = Number(cedula.slice(0, 2));
  if (province < 1 || province > 24 || Number(cedula[2]) > 5) return false;
  const total = [2, 1, 2, 1, 2, 1, 2, 1, 2].reduce((sum, factor, index) => {
    const product = Number(cedula[index]) * factor;
    return sum + (product >= 10 ? product - 9 : product);
  }, 0);
  return (total % 10 === 0 ? 0 : 10 - (total % 10)) === Number(cedula[9]);
}

function createReviewHandler({ db, FieldValue, logger, enforceRateLimit,
  rateWindowMs, rateLimit, httpUtils, allowedOrigins, identityHashSecret }) {
  return async (request, response) => {
    const requestId = httpUtils.getRequestId(request);
    response.set("x-request-id", requestId);
    if (request.method === "OPTIONS") return response.status(204).send("");
    if (request.method !== "POST") return response.status(405).json({ ok: false, error: "method-not-allowed" });
    const origin = String(request.get("origin") || "");
    if (!httpUtils.isOriginAllowed(origin, allowedOrigins)) {
      return response.status(403).json({ ok: false, error: "origin-not-allowed" });
    }
    if (!httpUtils.isJsonRequest(request)) {
      return response.status(415).json({ ok: false, error: "unsupported-media-type" });
    }
    const ip = httpUtils.getClientIp(request);
    const rateCheck = await enforceRateLimit(`reviews:${ip}`, rateLimit, rateWindowMs);
    if (!rateCheck.allowed) return response.status(429).json({ ok: false, error: "rate-limited" });

    if (!httpUtils.hasValidTextFields(request.body, {
      nombre: 80, cedula: 20, tipoObjetivo: 24, objetivoId: 140,
      objetivoNombre: 120, isla: 80, opinion: 600,
    }) || !["number", "string"].includes(typeof request.body?.calificacion)) {
      return response.status(400).json({ ok: false, error: "invalid-payload" });
    }
    const nombre = httpUtils.normalizeText(request.body?.nombre, 80);
    const cedula = String(request.body?.cedula || "").replace(/\D/g, "");
    const tipoObjetivo = httpUtils.normalizeText(request.body?.tipoObjetivo, 24);
    const objetivoId = httpUtils.normalizeText(request.body?.objetivoId, 140);
    const objetivoNombre = httpUtils.normalizeText(request.body?.objetivoNombre, 120);
    const isla = httpUtils.normalizeText(request.body?.isla, 80);
    const opinion = httpUtils.normalizeText(request.body?.opinion, 600);
    const calificacion = Number(request.body?.calificacion);
    if (!nombre || !isValidCedula(cedula) || !["isla", "establecimiento", "atractivo"].includes(tipoObjetivo)
      || !objetivoId || !objetivoNombre || !isla || opinion.length < 10
      || !Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) {
      return response.status(400).json({ ok: false, error: "invalid-payload" });
    }
    const identityHash = httpUtils.hashValue(
      `${cedula}:${tipoObjetivo}:${objetivoId}`,
      identityHashSecret,
    ).hash;
    if (!identityHash) return response.status(503).json({ ok: false, error: "reviews-not-configured" });

    try {
      const identityRef = db.collection("resenas_identidad").doc(identityHash);
      const reviewRef = db.collection("resenas_turisticas").doc();
      await db.runTransaction(async (transaction) => {
        if ((await transaction.get(identityRef)).exists) {
          const error = new Error("duplicate-review");
          error.code = "duplicate-review";
          throw error;
        }
        transaction.create(identityRef, { reviewId: reviewRef.id, createdAt: FieldValue.serverTimestamp() });
        transaction.create(reviewRef, { nombre, tipoObjetivo, objetivoId, objetivoNombre, isla,
          calificacion, opinion, estado: "pendiente", fecha: FieldValue.serverTimestamp() });
      });
      logger.info("review submitted", { requestId, code: "review-pending", reviewId: reviewRef.id });
      return response.status(201).json({ ok: true, reviewId: reviewRef.id, status: "pendiente", requestId });
    } catch (error) {
      if (error.code === "duplicate-review") return response.status(409).json({ ok: false, error: "duplicate-review" });
      logger.error("submitReview error", { requestId, code: "review-write-failed" });
      return response.status(500).json({ ok: false, error: "internal" });
    }
  };
}

module.exports = { createReviewHandler, isValidCedula };
