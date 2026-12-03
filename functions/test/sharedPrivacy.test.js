const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { verifyCaptcha } = require("../src/lib/captcha");
const { assertFreshSession } = require("../src/lib/adminAuth");
const { validateAnonymousSurvey, anonymousSurveyKey, incrementSurveyStats } = require("../src/lib/anonymousSurvey");
const { normalizeWebSubscription, sanitizeNotificationData, managementToken, matchesSegment } = require("../src/lib/pushContract");
const { createSurveyHandler } = require("../src/handlers/survey");
const httpUtils = require("../src/lib/httpUtils");
const { mergeAccessProjection, timestampVersion } = require("../src/lib/accessProjection");

const validSurvey = { action: "submit_anonymous", surveyId: "satisfaccion-v1", installationId: "fictional-installation-001",
  captchaToken: "test-challenge", locale: "es", answers: { usability: 5, design: 4, information: 5, foundInformation: "si" } };

test("sesión de 24 horas usa auth_time original y rechaza ausencia, futuro y caducidad", () => {
  assert.doesNotThrow(() => assertFreshSession({ auth_time: 100000 }, 100001));
  assert.doesNotThrow(() => assertFreshSession({ auth_time: 100000 }, 186399));
  for (const token of [{}, { auth_time: "oops" }, { auth_time: 100000 }, { auth_time: 200000 }]) {
    assert.throws(() => assertFreshSession(token, 186400), { code: "unauthenticated" });
  }
});

test("proyección de acceso no resucita un perfil revocado con un evento anterior", () => {
  const old = { active: true, role: "editor", validAfter: 10, sourceVersion: timestampVersion({ seconds: 100, nanoseconds: 2 }) };
  const revoked = { active: false, role: "visualizador", validAfter: 20, sourceVersion: timestampVersion({ seconds: 100, nanoseconds: 3 }) };
  assert.equal(mergeAccessProjection(revoked, old), undefined);
  assert.equal(mergeAccessProjection(revoked, { ...revoked, active: true }), undefined);
  const reactivated = { ...old, sourceVersion: timestampVersion({ seconds: 101 }) };
  assert.equal(mergeAccessProjection(revoked, reactivated).active, true);
  assert.equal(mergeAccessProjection(revoked, reactivated).validAfter, 20);
});

test("reCAPTCHA v3 exige score >=0.5, acción y hostname del sitio", async () => {
  const base = { success: true, score: 0.5, action: "survey_submit", hostname: "promoweapp.web.app" };
  const verify = data => verifyCaptcha({ token: "fixture", secret: "fixture", provider: "recaptchav3",
    expectedAction: "survey_submit", allowedHostnames: ["promoweapp.web.app"],
    fetchFn: async () => ({ ok: true, json: async () => data }) });
  assert.equal((await verify(base)).ok, true);
  for (const change of [{ score: 0.49 }, { score: null }, { action: "login" }, { hostname: "foreign.test" }, { success: false }, { "error-codes": ["over-free-quota"] }]) {
    assert.equal((await verify({ ...base, ...change })).ok, false);
  }
  assert.equal((await verifyCaptcha({ secret: "fixture", provider: "unknown" })).ok, false);
});

test("el proveedor de ensayo no puede habilitarse fuera del emulador demo", async () => {
  const previous = { FUNCTIONS_EMULATOR: process.env.FUNCTIONS_EMULATOR, GCLOUD_PROJECT: process.env.GCLOUD_PROJECT };
  try {
    process.env.FUNCTIONS_EMULATOR = "true";
    process.env.GCLOUD_PROJECT = "promoweapp";
    assert.equal((await verifyCaptcha({ token: "emulator-only-pass", secret: "test", provider: "emulator" })).ok, false);
    process.env.GCLOUD_PROJECT = "demo-promoweapp";
    assert.equal((await verifyCaptcha({ token: "emulator-only-pass", secret: "test", provider: "emulator" })).ok, true);
    assert.equal((await verifyCaptcha({ token: "invalid", secret: "test", provider: "emulator" })).ok, false);
  } finally {
    for (const [key, value] of Object.entries(previous)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});

test("encuesta anónima rechaza datos personales, campos extra y puntuación fuera de rango", () => {
  assert.equal(validateAnonymousSurvey(validSurvey).ok, true);
  for (const change of [{ nombre: "Persona" }, { cedula: "1710034065" }, { comment: "texto" },
    { installationId: "short" }, { surveyId: "other" }, { answers: { ...validSurvey.answers, usability: 0 } },
    { answers: { ...validSurvey.answers, design: "5" } }, { answers: [] }]) {
    assert.equal(validateAnonymousSurvey({ ...validSurvey, ...change }).ok, false);
  }
  const key = anonymousSurveyKey(validSurvey.surveyId, validSurvey.installationId, "test-secret");
  assert.match(key, /^[a-f0-9]{64}$/);
  assert.notEqual(key, anonymousSurveyKey("different", validSurvey.installationId, "test-secret"));
  assert.equal(anonymousSurveyKey(validSurvey.surveyId, validSurvey.installationId, ""), null);
});

test("transacción de encuesta deduplica y actualiza el mismo agregado sin PII", async () => {
  const docs = new Map();
  let counter = 0;
  const ref = (collection, id) => ({ id, path: `${collection}/${id}` });
  const db = { collection: name => ({ doc: id => ref(name, id || `fixture-${++counter}`) }),
    runTransaction: async callback => callback({
      get: async reference => ({ exists: docs.has(reference.path), data: () => docs.get(reference.path) }),
      set: (reference, data) => docs.set(reference.path, data),
    }) };
  const handler = createSurveyHandler({ db, FieldValue: { serverTimestamp: () => "timestamp" }, httpUtils,
    logger: { info() {}, warn() {}, error() {} }, allowedOrigins: ["https://promoweapp.web.app"],
    enforceRateLimit: async () => ({ allowed: true }), rateLimit: 10, rateWindowMs: 600000,
    anonymousCaptcha: { secret: "test", provider: "recaptchav3", allowedHostnames: ["promoweapp.web.app"] },
    verifyCaptchaFn: async () => ({ ok: true }), ipHashSecret: "test-secret" });
  async function invoke(body) {
    const response = { statusCode: 200, status(code) { this.statusCode = code; return this; }, set() {}, json(value) { this.body = value; return this; } };
    await handler({ method: "POST", body, ip: "127.0.0.1", get: key => ({ origin: "https://promoweapp.web.app", "content-type": "application/json" })[key] }, response);
    return response;
  }
  assert.equal((await invoke(validSurvey)).statusCode, 200);
  assert.equal((await invoke(validSurvey)).statusCode, 409);
  const response = [...docs].find(([path]) => path.startsWith("encuestas_satisfaccion/"))[1];
  for (const key of ["nombre", "cedula", "email", "phone", "installationId", "ip"]) assert.equal(response[key], undefined);
  const stats = docs.get("surveyStatistics/satisfaccion-v1");
  assert.equal(stats.total, 1);
  assert.equal(stats.questions.design["4"], 1);
  assert.equal(incrementSurveyStats(stats, validSurvey.answers).questions.design["4"], 2);
});

test("Web Push impide SSRF, secretos de gestión se aíslan por instalación y destinos externos", () => {
  const curve = crypto.createECDH("prime256v1"); curve.generateKeys();
  const subscription = { endpoint: "https://fcm.googleapis.com/fcm/send/fictional", keys: { p256dh: curve.getPublicKey().toString("base64url"), auth: crypto.randomBytes(16).toString("base64url") } };
  assert.equal(normalizeWebSubscription(subscription).endpoint, subscription.endpoint);
  for (const endpoint of ["http://fcm.googleapis.com/a", "https://127.0.0.1/a", "https://fcm.googleapis.com.evil.test/a", "https://user@fcm.googleapis.com/a", "https://fcm.googleapis.com:8443/a"]) {
    assert.throws(() => normalizeWebSubscription({ ...subscription, endpoint }), { code: "invalid-argument" });
  }
  assert.notEqual(managementToken("endpoint", "installation-1", "secret"), managementToken("endpoint", "installation-2", "secret"));
  assert.equal(managementToken("endpoint", "installation-1", "secret"), managementToken("endpoint", "installation-1", "secret"));
  for (const data of [{ path: "//evil.test" }, { url: "https://evil.test", path: "/" }, { path: "/\\evil" }]) {
    assert.throws(() => sanitizeNotificationData(data), { code: "invalid-argument" });
  }
  assert.equal(matchesSegment("editor", "editores"), true);
  assert.equal(matchesSegment("visualizador", "editores"), false);
  assert.equal(matchesSegment("editor", "turistas"), false);
});
