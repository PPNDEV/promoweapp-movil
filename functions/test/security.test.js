const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createRequire } = require("node:module");
const { verifyRole } = require("../src/lib/adminAuth");
const { assertDocumentId, assertRole, assertNewUserCredentials } = require("../src/lib/adminValidation");
const { createRateLimiter } = require("../src/lib/rateLimiter");
const httpUtils = require("../src/lib/httpUtils");
const { createContactHandler } = require("../src/handlers/contact");
const { createReviewHandler } = require("../src/handlers/reviews");
const { createSurveyHandler } = require("../src/handlers/survey");
const { updateUserAccessProfile } = require("../src/lib/adminAccounts");

function databaseFixture(initial = {}) {
  const docs = new Map(Object.entries(initial));
  let nextId = 0;
  const writes = [];
  const snapshot = (ref) => ({ id: ref.id, ref, exists: docs.has(ref.path), data: () => docs.get(ref.path) });
  const write = (ref, data, options = {}) => {
    writes.push({ path: ref.path, data });
    docs.set(ref.path, options.merge ? { ...docs.get(ref.path), ...data } : data);
  };
  const collection = (name, filters = []) => ({
      where: (field, operator, value) => collection(name, [...filters, { field, value }]),
      get: async () => ({ docs: [...docs.keys()].filter((key) => key.startsWith(`${name}/`)
        && key.split("/").length === 2 && filters.every(({ field, value }) => docs.get(key)?.[field] === value))
        .map((key) => snapshot({ path: key, id: key.split("/")[1] })) }),
      doc: (id = `doc-${++nextId}`) => ({
        id, path: `${name}/${id}`,
        get() { return Promise.resolve(snapshot(this)); },
        set(data, options) { write(this, data, options); return Promise.resolve(); },
      }),
      add(data) { const ref = this.doc(); write(ref, data); return Promise.resolve(ref); },
    });
  const db = {
    collection,
    runTransaction: async (callback) => callback({
      get: async (ref) => ref.path ? snapshot(ref) : ref.get(),
      create: (ref, data) => write(ref, data),
      set: (ref, data, options) => write(ref, data, options),
      update: (ref, data) => write(ref, data, { merge: true }),
    }),
  };
  return { db, docs, writes };
}

const logger = { info() {}, warn() {}, error() {} };
const FieldValue = { serverTimestamp: () => "SERVER_TIMESTAMP" };

function adminFixture(initialProfile, authUser, otherAccounts = {}) {
  const fixture = databaseFixture({ "usersPublic/local-user": initialProfile,
    ...Object.fromEntries(Object.entries(otherAccounts).map(([uid, entry]) => [`usersPublic/${uid}`, entry.profile])),
  });
  const claims = [];
  const authService = {
    getUser: async (uid) => {
      const record = uid === "local-user" ? authUser : otherAccounts[uid]?.auth;
      if (!record) { const error = new Error("Local account not found"); error.code = "auth/user-not-found"; throw error; }
      return record;
    },
    setCustomUserClaims: async (uid, value) => claims.push({ uid, value }),
    listUsers: async () => ({ users: [{ uid: "local-user", ...authUser },
      ...Object.entries(otherAccounts).filter(([, entry]) => entry.auth).map(([uid, entry]) => ({ uid, ...entry.auth })),
    ] }),
  };
  const filename = path.resolve(__dirname, "../src/admin.js");
  const localRequire = createRequire(filename);
  const mockAdmin = { firestore: () => fixture.db, auth: () => authService };
  mockAdmin.firestore.FieldValue = FieldValue;
  const module = { exports: {} };
  const context = {
    module, exports: module.exports,
    require: (name) => {
      if (name === "firebase-admin") return mockAdmin;
      if (name === "firebase-functions/logger") return logger;
      if (name === "./lib/accessProjection") return { refreshUserAccess: async () => {} };
      if (name === "firebase-functions/v2/https") {
        return { ...localRequire(name), onCall: (options, handler) => ({ options, run: handler }) };
      }
      if (name === "./lib/adminAuth") return {
        ...localRequire(name),
        verifyRole: (db, uid, roles, token) => verifyRole(db, uid, roles, token, authService),
      };
      return localRequire(name);
    },
  };
  vm.runInNewContext(fs.readFileSync(filename, "utf8"), context, { filename });
  return { ...fixture, api: module.exports, claims, authService };
}

test("una cuenta administrativa no verificada o deshabilitada no permite demover al último administrador viable", async () => {
  for (const alternative of [{ disabled: false, emailVerified: false }, { disabled: true, emailVerified: true }]) {
    const fixture = adminFixture(
      { active: true, role: "administrador" }, { disabled: false, emailVerified: true },
      { "other-admin": { profile: { active: true, role: "administrador" }, auth: alternative } },
    );
    const auth = { uid: "local-user", token: { auth_time: Math.floor(Date.now() / 1000), role: "administrador", email_verified: true } };
    await assert.rejects(fixture.api.adminUpdateUserRole.run({ auth, data: { uid: "local-user", role: "visualizador" } }), { code: "failed-precondition" });
    await assert.rejects(fixture.api.asignarRol.run({ auth, data: { targetUid: "local-user", newRole: "editor" } }), { code: "failed-precondition" });
    await assert.rejects(updateUserAccessProfile({
      db: fixture.db, authService: fixture.authService, uid: "local-user",
      authUser: { disabled: false, emailVerified: true }, publicData: { active: false },
    }), { code: "failed-precondition" });
    assert.equal(fixture.claims.length, 0);
    assert.equal(fixture.writes.length, 0);
  }
});

test("otro administrador activo y verificado permite democión aunque su claim aún requiera bootstrap", async () => {
  const fixture = adminFixture(
    { active: true, role: "administrador" }, { disabled: false, emailVerified: true },
    { "other-admin": { profile: { active: true, role: "administrador" }, auth: { disabled: false, emailVerified: true, customClaims: { role: "visualizador" } } } },
  );
  const result = await fixture.api.adminUpdateUserRole.run({
    auth: { uid: "local-user", token: { auth_time: Math.floor(Date.now() / 1000), role: "administrador", email_verified: true } },
    data: { uid: "local-user", role: "visualizador" },
  });
  assert.equal(result.success, true);
  assert.equal(fixture.docs.get("usersPublic/local-user").role, "visualizador");
  assert.equal(fixture.claims[0].value.role, "visualizador");
});

test("adminListUsers devuelve verificación real por fila para distinguir cuentas pendientes", async () => {
  const fixture = adminFixture(
    { active: true, role: "administrador" }, { disabled: false, emailVerified: true },
    { "other-admin": { profile: { active: true, role: "administrador" }, auth: { disabled: false, emailVerified: false } } },
  );
  const result = await fixture.api.adminListUsers.run({ auth: { uid: "local-user", token: { auth_time: Math.floor(Date.now() / 1000), role: "administrador", email_verified: true } } });
  assert.equal(result.users.find((user) => user.uid === "local-user").emailVerified, true);
  assert.equal(result.users.find((user) => user.uid === "other-admin").emailVerified, false);
});

test("bootstrap del administrador no verificado permite recuperación y retira claim privilegiado", async () => {
  const fixture = adminFixture(
    { active: true, role: "administrador" },
    { disabled: false, emailVerified: false, customClaims: { role: "administrador", locale: "es" } },
  );
  const result = await fixture.api.sincronizarMiRol.run({
    auth: { uid: "local-user", token: { auth_time: Math.floor(Date.now() / 1000), role: "administrador", email_verified: false } },
  });
  assert.equal(result.role, "administrador");
  assert.equal(result.requiresEmailVerification, true);
  assert.equal(result.emailVerified, false);
  assert.equal(fixture.claims[0].value.role, "visualizador");
  assert.equal(fixture.claims[0].value.locale, "es");
  assert.ok(Array.isArray(fixture.api.adminListUsers.options.cors));
  assert.equal(fixture.api.adminListUsers.options.cors.includes("*"), false);
});

test("bootstrap restablece claim administrativo solo después de verificación real", async () => {
  const fixture = adminFixture(
    { active: true, role: "administrador" },
    { disabled: false, emailVerified: true, customClaims: { role: "visualizador", locale: "es" } },
  );
  const result = await fixture.api.sincronizarMiRol.run({
    auth: { uid: "local-user", token: { auth_time: Math.floor(Date.now() / 1000), role: "visualizador", email_verified: true } },
  });
  assert.equal(result.requiresEmailVerification, false);
  assert.equal(fixture.claims[0].value.role, "administrador");
  assert.equal(fixture.claims[0].value.locale, "es");
});

test("callables administrativas rechazan anónimo y visualizador antes de acceder a datos", async () => {
  const fixture = adminFixture(
    { active: true, role: "visualizador" },
    { disabled: false, emailVerified: true },
  );
  for (const name of ["adminListUsers", "adminUpsertContent", "adminDeleteSurvey", "adminUpdateReviewStatus",
    "adminGetContentState", "adminListContentHistory", "adminGetContentVersion", "adminRestoreContentVersion"]) {
    await assert.rejects(fixture.api[name].run({ data: {} }), { code: "unauthenticated" });
    await assert.rejects(fixture.api[name].run({
      auth: { uid: "local-user", token: { auth_time: Math.floor(Date.now() / 1000), role: "visualizador", email_verified: true } }, data: {},
    }), { code: "permission-denied" });
  }
  assert.equal(fixture.writes.length, 0);
});

const origin = "https://promoweapp.web.app";
const dependencies = (db) => ({
  db, FieldValue, logger, httpUtils, allowedOrigins: [origin],
  enforceRateLimit: async () => ({ allowed: true }),
  rateWindowMs: 600000, rateLimit: 5,
  captcha: { secret: "test-only-captcha-secret" },
  verifyCaptchaFn: async ({ token }) => ({ ok: token === "local-valid-captcha" }),
  ipHashSecret: "test-only-hmac-key",
  identityHashSecret: "test-only-hmac-key",
});
async function invoke(handler, body, headers = {}, method = "POST") {
  const request = {
    method, body, ip: "127.0.0.1",
    get: (name) => ({ origin, "content-type": "application/json", ...headers })[name],
  };
  const response = {
    code: 200, body: null,
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
    set() { return this; }, send(body) { this.body = body; return this; },
  };
  await handler(request, response);
  return response;
}

test("autorización exige sesión, perfil activo, claim coherente y correo real verificado", async () => {
  const { db, docs } = databaseFixture({ "usersPublic/admin": { active: true, role: "administrador" } });
  let user = { disabled: false, emailVerified: true, tokensValidAfterTime: "2020-01-01T00:00:00Z" };
  const auth = { getUser: async () => user };
  const token = { auth_time: Math.floor(Date.now() / 1000), role: "administrador", email_verified: true, auth_time: Math.floor(Date.now() / 1000) };
  const verify = (uid = "admin", claims = token) => verifyRole(db, uid, ["administrador"], claims, auth);
  assert.equal(await verify(), "administrador");
  await assert.rejects(verify(null), { code: "unauthenticated" });
  await assert.rejects(verify("no-profile"), { code: "permission-denied" });
  await assert.rejects(verify("admin", { ...token, role: "visualizador" }), { code: "permission-denied" });
  await assert.rejects(verify("admin", { ...token, email_verified: false }), { code: "failed-precondition" });
  user = { ...user, emailVerified: false };
  await assert.rejects(verify(), { code: "failed-precondition" });
  user = { ...user, disabled: true, emailVerified: true };
  await assert.rejects(verify(), { code: "permission-denied" });
  user = { ...user, disabled: false, tokensValidAfterTime: "2031-01-01T00:00:00Z" };
  await assert.rejects(verify(), { code: "unauthenticated" });
  docs.set("usersPublic/admin", { active: false, role: "administrador" });
  await assert.rejects(verify(), { code: "permission-denied" });
});

test("un editor tiene permisos explícitos pero no puede ejercer funciones administrativas", async () => {
  const { db } = databaseFixture({ "usersPublic/editor": { active: true, role: "editor" } });
  const auth = { getUser: async () => ({ disabled: false, emailVerified: false }) };
  const token = { auth_time: Math.floor(Date.now() / 1000), role: "editor" };
  assert.equal(await verifyRole(db, "editor", ["editor", "administrador"], token, auth), "editor");
  await assert.rejects(verifyRole(db, "editor", ["administrador"], token, auth), { code: "permission-denied" });
});

test("IDs administrativos no admiten rutas anidadas ni roles arbitrarios", () => {
  assert.equal(assertDocumentId("contenido-01"), "contenido-01");
  for (const id of ["../secreto", "a/b/c", "..", " ", "a\n", {}, ["id"]]) {
    assert.throws(() => assertDocumentId(id), { code: "invalid-argument" });
  }
  assert.equal(assertRole("editor"), "editor");
  assert.throws(() => assertRole("superadmin"), { code: "invalid-argument" });
});

test("alta de usuarios impide contraseñas débiles y acepta frases largas", () => {
  const valid = { email: "test@example.com", displayName: "Cuenta local", password: "Una frase única 2026!" };
  assert.doesNotThrow(() => assertNewUserCredentials(valid));
  for (const password of ["123456", "password123456", "aaaaaaaaaaaa", "x".repeat(129), []]) {
    assert.throws(() => assertNewUserCredentials({ ...valid, password }), { code: "invalid-argument" });
  }
});

test("contacto rechaza tipos inválidos y exceso de longitud sin escribir datos", async () => {
  const fixture = databaseFixture();
  const handler = createContactHandler(dependencies(fixture.db));
  const body = { nombre: "Visitante local", correo: "test@example.com", mensaje: "Consulta de prueba", captchaToken: "local-valid-captcha" };
  assert.equal((await invoke(handler, { ...body, nombre: { admin: true } })).code, 400);
  assert.equal((await invoke(handler, { ...body, mensaje: "x".repeat(1001) })).code, 400);
  assert.equal((await invoke(handler, { ...body, correo: "no-es-correo" })).body.error, "invalid-email");
  assert.equal(fixture.writes.length, 0);
  assert.equal((await invoke(handler, body)).code, 200);
  assert.equal(fixture.writes.length, 1);
  assert.equal(fixture.writes[0].data.ip, undefined);
});

const validReview = {
  nombre: "Visitante local", cedula: "1710034065", tipoObjetivo: "isla",
  objetivoId: "jambeli", objetivoNombre: "Isla Jambelí", isla: "Jambelí",
  calificacion: 5, opinion: "Experiencia de prueba en entorno local.",
};

test("reseña válida se guarda pendiente sin cédula y se rechaza duplicación", async () => {
  const fixture = databaseFixture();
  const handler = createReviewHandler(dependencies(fixture.db));
  assert.equal((await invoke(handler, validReview)).code, 201);
  const review = fixture.writes.find((entry) => entry.path.startsWith("resenas_turisticas/"));
  assert.equal(review.data.estado, "pendiente");
  assert.equal(review.data.cedula, undefined);
  assert.equal((await invoke(handler, validReview)).code, 409);
  assert.equal(fixture.writes.length, 2);
});

test("reseñas rechazan objetos, arrays, puntuación inválida y textos largos", async () => {
  const fixture = databaseFixture();
  const handler = createReviewHandler(dependencies(fixture.db));
  for (const change of [
    { nombre: {} }, { calificacion: [5] }, { calificacion: 5.5 },
    { opinion: "x".repeat(601) }, { tipoObjetivo: "desconocido" }, { cedula: "0000000000" },
  ]) assert.equal((await invoke(handler, { ...validReview, ...change })).code, 400);
  assert.equal(fixture.writes.length, 0);
});

const validSurvey = {
  action: "submit", cedula: "1710034065", nombre: "Visitante local",
  captchaToken: "local-valid-captcha",
  visitor_type: "nacional", country: "Ecuador", province: "El Oro",
  usability_rating: 5, design_rating: 4, information_rating: 5,
  found_information: "si", comment: "Encuesta de prueba local.",
};

test("encuesta declarada no se presenta como verificada y no conserva cédula", async () => {
  const fixture = databaseFixture();
  const handler = createSurveyHandler(dependencies(fixture.db));
  const result = await invoke(handler, validSurvey);
  assert.equal(result.code, 200);
  assert.equal(result.body.status, "registrada");
  const saved = fixture.writes.find((entry) => entry.path.startsWith("encuestas_satisfaccion/"));
  assert.equal(saved.data.otp_verified, false);
  assert.equal(saved.data.status, "registrada");
  assert.equal(saved.data.cedula, undefined);
  const contact = fixture.writes.find((entry) => entry.path.startsWith("surveyContacts/"));
  assert.equal(contact.data.verification_method, "cedula_declarada");
  assert.equal((await invoke(handler, validSurvey)).code, 409);
});

test("encuestas no generan OTP ficticio ni hashes de identificación sin secreto", async () => {
  const fixture = databaseFixture();
  const options = dependencies(fixture.db);
  const handler = createSurveyHandler({ ...options, ipHashSecret: "" });
  assert.equal((await invoke(handler, validSurvey)).body.error, "survey-not-configured");
  assert.equal((await invoke(handler, { ...validSurvey, action: "send_otp" })).body.error, "otp-not-configured");
  assert.equal((await invoke(handler, { action: "verify_otp", otp: "123456" })).code, 503);
  assert.equal(fixture.writes.length, 0);
});

test("encuestas rechazan tipos y puntuaciones inválidos", async () => {
  const fixture = databaseFixture();
  const handler = createSurveyHandler(dependencies(fixture.db));
  for (const change of [{ nombre: {} }, { design_rating: [4] }, { design_rating: 0 }, { comment: "x".repeat(701) }]) {
    assert.equal((await invoke(handler, { ...validSurvey, ...change })).code, 400);
  }
  assert.equal((await invoke(handler, { puntuacion: true })).code, 400);
  assert.equal((await invoke(handler, { puntuacion: 2.5 })).code, 400);
  assert.equal(fixture.writes.length, 0);
});

test("contacto y encuesta fallan cerrados sin configuración o token antibot", async () => {
  const fixture = databaseFixture();
  const options = dependencies(fixture.db);
  const contactBody = { nombre: "Prueba", correo: "test@example.com", mensaje: "Consulta local" };
  for (const [createHandler, body] of [[createContactHandler, contactBody], [createSurveyHandler, validSurvey]]) {
    const unconfigured = createHandler({ ...options, captcha: { secret: "" } });
    assert.equal((await invoke(unconfigured, body)).code, 503);
    const configured = createHandler(options);
    assert.equal((await invoke(configured, { ...body, captchaToken: "" })).body.error, "captcha-required");
    assert.equal((await invoke(configured, { ...body, captchaToken: "invalid-local-captcha" })).body.error, "captcha-failed");
  }
  assert.equal(fixture.writes.length, 0);
});

test("formularios rechazan otros orígenes y exceso de solicitudes también sin Origin", async () => {
  const fixture = databaseFixture();
  const options = dependencies(fixture.db);
  const handlers = [createReviewHandler(options), createContactHandler(options), createSurveyHandler(options)];
  for (const handler of handlers) {
    assert.equal((await invoke(handler, {}, { origin: "https://malicioso.example" })).code, 403);
    assert.equal((await invoke(handler, {}, { "content-type": "text/plain" })).code, 415);
  }
  for (const createHandler of [createReviewHandler, createContactHandler, createSurveyHandler]) {
    const handler = createHandler({ ...options, enforceRateLimit: async () => ({ allowed: false }) });
    assert.equal((await invoke(handler, {}, { origin: "" })).code, 429);
  }
  assert.equal(fixture.writes.length, 0);
});

test("rate limiter permite el límite, bloquea el siguiente y renueva ventana caducada", async () => {
  const fixture = databaseFixture();
  const { enforceRateLimit } = createRateLimiter({
    db: fixture.db, FieldValue, Timestamp: { fromMillis: (value) => value },
  });
  assert.equal((await enforceRateLimit("contact:127.0.0.1", 2, 60000)).allowed, true);
  assert.equal((await enforceRateLimit("contact:127.0.0.1", 2, 60000)).allowed, true);
  assert.equal((await enforceRateLimit("contact:127.0.0.1", 2, 60000)).allowed, false);
  assert.equal(fixture.writes.length, 2);
  const [key, stored] = [...fixture.docs][0];
  assert.match(key, /^rateLimits\/[a-f0-9]{64}$/);
  assert.equal(stored.count, 2);
  assert.ok(stored.expiresAt > stored.resetAt);
  fixture.docs.set(key, { ...stored, resetAt: Date.now() - 1 });
  assert.equal((await enforceRateLimit("contact:127.0.0.1", 2, 60000)).remaining, 1);
});
