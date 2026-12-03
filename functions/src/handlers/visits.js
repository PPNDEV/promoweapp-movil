function createVisitsHandler({
  db,
  FieldValue,
  logger,
  enforceRateLimit,
  rateWindowMs,
  rateLimit,
  httpUtils,
  allowedOrigins,
  analyticsHashSecret,
}) {
  const {
    getClientIp,
    getRequestId,
    isJsonRequest,
    isLikelyBot,
    isOriginAllowed,
    sanitizePath,
    sanitizeSessionId,
    normalizeRouteKey,
    hashValue,
  } = httpUtils;

  return async (request, response) => {
    if (request.method === "OPTIONS") {
      response.status(204).send("");
      return;
    }

    const trafficRef = db.collection("analytics").doc("traffic");

    if (request.method === "GET") {
      try {
        const snapshot = await trafficRef.get();
        const data = snapshot.exists ? snapshot.data() : {};
        response.set("Cache-Control", "public, max-age=30");
        response.status(200).json({
          ok: true,
          totalPageViews: Number(data?.totalPageViews || 0),
          totalSessions: Number(data?.totalSessions || 0),
        });
      } catch (error) {
        logger.error("countVisit metrics error", { code: "metrics-read-failed" });
        response.status(500).json({ ok: false, error: "internal" });
      }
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
      logger.warn("visits origin blocked", { code: "origin-not-allowed", requestId });
      response.status(403).json({ ok: false, error: "origin-not-allowed" });
      return;
    }

    const ip = getClientIp(request);
    const rateCheck = await enforceRateLimit(
      `visits:${ip}`,
      rateLimit,
      rateWindowMs,
    );
    if (!rateCheck.allowed) {
      logger.warn("visits rate limited", { requestId });
      response.status(429).json({ ok: false, error: "rate-limited" });
      return;
    }

    const userAgent = request.get("user-agent") || "";
    if (isLikelyBot(request, userAgent)) {
      response.status(202).json({ ok: true, ignored: "bot" });
      return;
    }

    const rawPath = request.body?.path;
    if (typeof rawPath !== "string") {
      response.status(400).json({ ok: false, error: "invalid-path" });
      return;
    }

    const path = sanitizePath(rawPath);
    if (!path.startsWith("/")) {
      response.status(400).json({ ok: false, error: "invalid-path-format" });
      return;
    }

    const routeKey = normalizeRouteKey(path);
    const sessionId = sanitizeSessionId(request.body?.sessionId);

    if (!sessionId) {
      response.status(400).json({ ok: false, error: "invalid-session" });
      return;
    }

    try {
      const sessionHash = hashValue(sessionId, analyticsHashSecret).hash;
      if (!sessionHash) {
        response.status(503).json({ ok: false, error: "analytics-not-configured" });
        return;
      }
      const sessionRef = db.collection("analyticsSessions").doc(sessionHash);
      const routeSessionRef = db
        .collection("analyticsRouteSessions")
        .doc(`${sessionHash}_${routeKey}`);

      await db.runTransaction(async (transaction) => {
        const [sessionSnapshot, routeSessionSnapshot] = await Promise.all([
          transaction.get(sessionRef),
          transaction.get(routeSessionRef),
        ]);
        const updates = {
          totalPageViews: FieldValue.increment(1),
          lastVisitAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
          [`routes.${routeKey}.path`]: routeKey === "home" ? "/" : `/${routeKey}`,
          [`routes.${routeKey}.views`]: FieldValue.increment(1),
          [`routes.${routeKey}.updatedAt`]: FieldValue.serverTimestamp(),
        };
        if (!sessionSnapshot.exists) {
          updates.totalSessions = FieldValue.increment(1);
          transaction.create(sessionRef, { createdAt: FieldValue.serverTimestamp() });
        }
        if (!routeSessionSnapshot.exists) {
          updates[`routes.${routeKey}.sessions`] = FieldValue.increment(1);
          transaction.create(routeSessionRef, { createdAt: FieldValue.serverTimestamp() });
        }
        transaction.set(trafficRef, updates, { merge: true });
      });

      logger.info("visit recorded", { requestId, routeKey });
      response.status(200).json({ ok: true });
    } catch (error) {
      logger.error("countVisit error", { code: "visits-write-failed", requestId });
      response.status(500).json({ ok: false, error: "internal" });
    }
  };
}

module.exports = {
  createVisitsHandler,
};
