const { setGlobalOptions } = require("firebase-functions/v2");
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const httpUtils = require("./lib/httpUtils");
const { createRateLimiter } = require("./lib/rateLimiter");
const { createVisitsHandler } = require("./handlers/visits");
const { createContactHandler } = require("./handlers/contact");
const { createSurveyHandler } = require("./handlers/survey");
const { createReviewHandler } = require("./handlers/reviews");

setGlobalOptions({ cpu: "gcf_gen1" });

admin.initializeApp();

const db = admin.firestore();
const { FieldValue, Timestamp } = require("firebase-admin/firestore");

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_CONTACT = 5;
const RATE_LIMIT_SURVEY = 10;
const RATE_LIMIT_VISITS = 120;
const RATE_LIMIT_REVIEWS = 5;
const enforceAppCheck = process.env.ENFORCE_APP_CHECK === "true";

const DEFAULT_ALLOWED_ORIGINS = [
  "https://promoweapp.web.app",
  "https://promoweapp.firebaseapp.com",
  "http://localhost:5173",
  "http://localhost",
  "capacitor://localhost",
];

const configuredOrigins = httpUtils.parseAllowedOrigins(process.env.ALLOWED_ORIGINS);
const allowedOrigins = configuredOrigins.length > 0
  ? configuredOrigins
  : DEFAULT_ALLOWED_ORIGINS;
const corsOption = allowedOrigins;
const captchaProvider = process.env.CAPTCHA_PROVIDER || "turnstile";
const captchaSecret = defineSecret("CAPTCHA_SECRET");
const ipHashSecret = defineSecret("IP_HASH_SECRET");
const surveyCaptchaSecret = defineSecret("SURVEY_CAPTCHA_SECRET");
const protectedCaptcha = {
  get secret() {
    return process.env.CAPTCHA_SECRET || captchaSecret.value() || "";
  },
  provider: captchaProvider,
};
const surveyCaptcha = {
  get secret() {
    return process.env.CAPTCHA_SECRET || captchaSecret.value() || "";
  },
  provider: captchaProvider,
};
const anonymousSurveyCaptcha = {
  get secret() { return process.env.SURVEY_CAPTCHA_SECRET || surveyCaptchaSecret.value() || ""; },
  provider: process.env.SURVEY_CAPTCHA_PROVIDER || "recaptchav3",
  allowedHostnames: (process.env.SURVEY_CAPTCHA_HOSTNAMES || "promoweapp.web.app,promoweapp.firebaseapp.com").split(",").map(value => value.trim()).filter(Boolean),
};

const { enforceRateLimit } = createRateLimiter({ db, FieldValue, Timestamp });

const visitsHandler = createVisitsHandler({
  db,
  FieldValue,
  logger,
  enforceRateLimit,
  rateWindowMs: RATE_WINDOW_MS,
  rateLimit: RATE_LIMIT_VISITS,
  httpUtils,
  allowedOrigins,
  analyticsHashSecret: process.env.IP_HASH_SECRET || "",
});

const contactHandler = createContactHandler({
  db,
  FieldValue,
  logger,
  enforceRateLimit,
  rateWindowMs: RATE_WINDOW_MS,
  rateLimit: RATE_LIMIT_CONTACT,
  httpUtils,
  allowedOrigins,
  captcha: protectedCaptcha,
  ipHashSecret: process.env.IP_HASH_SECRET || "",
});

const surveyHandler = createSurveyHandler({
  db,
  FieldValue,
  logger,
  enforceRateLimit,
  rateWindowMs: RATE_WINDOW_MS,
  rateLimit: RATE_LIMIT_SURVEY,
  httpUtils,
  allowedOrigins,
  captcha: surveyCaptcha,
  anonymousCaptcha: anonymousSurveyCaptcha,
  ipHashSecret: process.env.IP_HASH_SECRET || "",
});

const reviewHandler = createReviewHandler({
  db, FieldValue, logger, enforceRateLimit,
  rateWindowMs: RATE_WINDOW_MS, rateLimit: RATE_LIMIT_REVIEWS,
  httpUtils, allowedOrigins,
  identityHashSecret: process.env.IP_HASH_SECRET || "",
});

exports.countVisit = onRequest(
  {
    region: "us-central1",
    cors: corsOption,
    invoker: "public",
    maxInstances: 10,
    enforceAppCheck,
    secrets: [ipHashSecret],
  },
  visitsHandler,
);

exports.submitContactMessage = onRequest(
  {
    region: "us-central1",
    cors: corsOption,
    invoker: "public",
    maxInstances: 10,
    enforceAppCheck,
    secrets: [captchaSecret, ipHashSecret],
  },
  contactHandler,
);

exports.submitSurvey = onRequest(
  {
    region: "us-central1",
    cors: corsOption,
    invoker: "public",
    maxInstances: 10,
    enforceAppCheck,
    secrets: [captchaSecret, ipHashSecret, surveyCaptchaSecret],
  },
  surveyHandler,
);

exports.submitReview = onRequest(
  { region: "us-central1", cors: corsOption, invoker: "public", maxInstances: 10, secrets: [ipHashSecret], enforceAppCheck },
  reviewHandler,
);

const adminFunctions = require("./admin");
exports.adminUpsertContent = adminFunctions.adminUpsertContent;
exports.editorListSubmissions = adminFunctions.editorListSubmissions;
exports.editorGetSubmission = adminFunctions.editorGetSubmission;
exports.editorSubmissionProjection = require("./editorialProjection").editorSubmissionProjection;
exports.adminUpsertSection = adminFunctions.adminUpsertSection;
exports.adminDeleteContent = adminFunctions.adminDeleteContent;
exports.adminGetContentState = adminFunctions.adminGetContentState;
exports.adminListContentHistory = adminFunctions.adminListContentHistory;
exports.adminGetContentVersion = adminFunctions.adminGetContentVersion;
exports.adminRestoreContentVersion = adminFunctions.adminRestoreContentVersion;
exports.aprobarPublicacion = adminFunctions.aprobarPublicacion;
exports.rechazarPublicacion = adminFunctions.rechazarPublicacion;
exports.adminCreateUser = adminFunctions.adminCreateUser;
exports.adminListUsers = adminFunctions.adminListUsers;
exports.adminUpdateUserRole = adminFunctions.adminUpdateUserRole;
exports.adminDeleteUser = adminFunctions.adminDeleteUser;
exports.asignarRol = adminFunctions.asignarRol;
exports.adminDeleteSurvey = adminFunctions.adminDeleteSurvey;
exports.adminDeleteContactMessage = adminFunctions.adminDeleteContactMessage;
exports.adminUpdateReviewStatus = adminFunctions.adminUpdateReviewStatus;
exports.adminDeleteReview = adminFunctions.adminDeleteReview;
exports.sincronizarMiRol = adminFunctions.sincronizarMiRol;
exports.syncUserAccessProjection = require("./lib/accessProjection").syncUserAccessProjection;

const pushNotifications = require("./pushNotifications");
exports.registerPushToken = pushNotifications.registerPushToken;
exports.unregisterPushToken = pushNotifications.unregisterPushToken;
exports.adminSendPushNotification = pushNotifications.adminSendPushNotification;

const editorRequests = require("./handlers/editorRequests");
exports.solicitarCuentaEditor = editorRequests.solicitarCuentaEditor;
exports.aprobarSolicitudEditor = editorRequests.aprobarSolicitudEditor;
exports.rechazarSolicitudEditor = editorRequests.rechazarSolicitudEditor;
if (process.env.DISABLE_EDITOR_MAIL !== "true") {
  exports.deliverEditorNotification = require("./lib/editorNotifications").createEditorNotificationDelivery();
}
