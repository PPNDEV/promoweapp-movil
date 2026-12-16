import test from "node:test";
import assert from "node:assert/strict";
import { submissionReceipt, filterSubmissions, listingFormData } from "../src/lib/editorSubmissions.js";
import { favoriteKey, readFavorites, toggleFavorite, visitorInstallationId } from "../src/lib/visitorPreferences.js";
import { dismissSurveyInvitation, rememberSurveyResponse, shouldInviteToSurvey } from "../src/lib/visitorPreferences.js";
import { sessionRemainingMs, MAX_SESSION_MS } from "../src/lib/sessionPolicy.js";
import { browserPosition } from "../src/lib/browserLocation.js";
import { surveyStatisticRows, surveyStatisticsCsv } from "../src/lib/surveyStatistics.js";
import fs from "node:fs";
import vm from "node:vm";
import { immutableImageUpload } from "../src/lib/immutableImageUpload.js";

const form = { nombre: "  Posada de prueba  ", descripcion: "Texto de ensayo", isla: "Jambelí", ubicacion: "Muelle", contacto: "", imagen: "", lat: "", lng: "", precio: "0" };
test("immutable image upload recovers lost response without overwriting published object", async () => {
  let writes = 0, reads = 0;
  assert.equal(await immutableImageUpload(async () => "https://existing.test/image", async () => { writes++; }), "https://existing.test/image");
  assert.equal(writes, 0);
  const value = await immutableImageUpload(async () => { reads++; if (reads === 1) throw Object.assign(Error("missing"), { code: "storage/object-not-found" }); return "https://new.test/image"; }, async () => { writes++; });
  assert.equal(value, "https://new.test/image"); assert.equal(writes, 1); assert.equal(reads, 2);
  await assert.rejects(immutableImageUpload(async () => { throw Object.assign(Error("offline"), { code: "storage/retry-limit-exceeded" }); }, async () => { writes++; }));
  assert.equal(writes, 1, "uncertain lookup must not attempt PUT");
});
test("editor retains unconfirmed submissions and checks matching durable receipt", () => {
  const receipt = { durable: true, receiptVersion: 1, submissionId: "web-submission-1234", pendingId: "pending-1", targetId: "listing-1", estado: "pendiente" };
  assert.equal(submissionReceipt(receipt, receipt.submissionId), receipt);
  assert.throws(() => submissionReceipt({ success: true, pending: true, id: "listing-1" }, receipt.submissionId));
  assert.throws(() => submissionReceipt(receipt, "another-submission"));
  assert.throws(() => submissionReceipt({ ...receipt, durable: false }, receipt.submissionId));
  assert.equal(submissionReceipt({ ...receipt, estado: "aprobado" }, receipt.submissionId).estado, "aprobado");
});
test("editor listing preserves zero, strips server-owned data and syncs Spanish source", () => {
  const result = listingFormData(form, "hospedajes", { ownerUid: "other", approvedBy: "admin", id: "listing", translations: { es: { nombre: "Viejo" }, en: { nombre: "Old" } } });
  assert.equal(result.precio, 0); assert.equal(result.nombre, "Posada de prueba");
  assert.equal(result.ownerUid, undefined); assert.equal(result.approvedBy, undefined); assert.equal(result.id, undefined);
  assert.equal(result.translations.es.nombre, "Posada de prueba"); assert.equal(result.translations.en.nombre, "Old");
});
test("editor listing rejects partial coordinates and dangerous media URLs", () => {
  assert.throws(() => listingFormData({ ...form, lat: "-3.2" }, "hospedajes"));
  assert.throws(() => listingFormData({ ...form, lat: "-3.2", lng: "181" }, "hospedajes"));
  assert.throws(() => listingFormData({ ...form, imagen: "javascript:alert(1)" }, "hospedajes"));
  assert.throws(() => listingFormData({ ...form, precio: "-1" }, "hospedajes"));
  assert.deepEqual([listingFormData({ ...form, lat: "0", lng: "0" }, "hospedajes").lat, listingFormData({ ...form, lat: "0", lng: "0" }, "hospedajes").lng], [0, 0]);
});
test("editor keeps optional ERS ingredients and scientific name in their categories", () => {
  assert.equal(listingFormData({ ...form, ingredientes: "  Mariscos, arroz  " }, "gastronomia").ingredientes, "Mariscos, arroz");
  assert.equal(listingFormData({ ...form, nombreCientifico: "  Rhizophora mangle  " }, "floraFauna").nombreCientifico, "Rhizophora mangle");
});
test("submission filters use status and correlation identifiers", () => {
  const rows = [{ estado: "pendiente", pendingId: "queue-42", createdAt: 1, data: { nombre: "Posada" } }, { estado: "rechazado", createdAt: 2, data: { nombre: "Restaurante" } }];
  assert.equal(filterSubmissions(rows, "pendiente", "42").length, 1);
  assert.equal(filterSubmissions(rows, "rechazado", "posada").length, 0);
  assert.equal(filterSubmissions(rows, "todos", "")[0].estado, "rechazado");
});
const memory = () => { const map = new Map(); return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) }; };
test("survey invitation is dismissed per tab and suppressed across visits after a response", () => {
  const browser = { localStorage: memory(), sessionStorage: memory() };
  browser.localStorage.setItem("promoweapp-installation-v1", "unrelated-installation");
  assert.equal(shouldInviteToSurvey(browser), true);
  dismissSurveyInvitation(browser);
  assert.equal(shouldInviteToSurvey(browser), false);
  browser.sessionStorage = memory();
  assert.equal(shouldInviteToSurvey(browser), true);
  rememberSurveyResponse(browser);
  browser.sessionStorage = memory();
  assert.equal(shouldInviteToSurvey(browser), false);
});
test("unavailable storage does not block navigation or fail a survey receipt", () => {
  const blocked = { get localStorage() { throw Error("blocked"); } };
  assert.equal(shouldInviteToSurvey(blocked), false);
  assert.doesNotThrow(() => dismissSurveyInvitation(blocked));
  assert.doesNotThrow(() => rememberSurveyResponse(blocked));
});
test("favorites keep stable identifiers across title and locale changes", () => {
  const storage = memory();
  const key = favoriteKey("hospedajes", { origin: "listing", id: "public-stable-id", title: "Posada" });
  assert.equal(key, favoriteKey("hospedajes", { origin: "listing", id: "public-stable-id", title: "Lodge" }));
  toggleFavorite(key, storage); assert.deepEqual(readFavorites(storage), [key]);
  toggleFavorite(key, storage); assert.deepEqual(readFavorites(storage), []);
});
test("visitor pseudonym is random and stable without personal data", () => {
  const storage = memory(), crypto = { getRandomValues: bytes => bytes.fill(21) };
  const first = visitorInstallationId(storage, crypto);
  assert.match(first, /^[a-f0-9]{48}$/);
  assert.equal(visitorInstallationId(storage, { getRandomValues: () => { throw Error("must not regenerate"); } }), first);
});
test("session limit uses original auth_time and expires at exactly 24 hours", () => {
  const auth = 1800000000;
  assert.equal(sessionRemainingMs(auth, auth * 1000 + MAX_SESSION_MS - 1), 1);
  assert.equal(sessionRemainingMs(auth, auth * 1000 + MAX_SESSION_MS), 0);
  assert.equal(sessionRemainingMs(undefined), 0);
  assert.equal(sessionRemainingMs(auth + 1000, auth * 1000), 0);
});
test("geolocation handles granted position, denied permission and timeout", async () => {
  let prompted = false;
  await assert.rejects(browserPosition({ permissions: { query: async () => ({ state: "denied" }) }, geolocation: { getCurrentPosition: () => { prompted = true; } } }), /bloqueada/);
  assert.equal(prompted, false);
  const result = await browserPosition({ geolocation: { getCurrentPosition: (resolve, reject, options) => { assert.equal(options.timeout, 10000); resolve({ coords: { latitude: -3.2, longitude: -80.1, accuracy: 12 } }); } } });
  assert.deepEqual(result, { lat: -3.2, lng: -80.1, accuracy: 12 });
  await assert.rejects(browserPosition({ geolocation: { getCurrentPosition: (resolve, reject) => reject({ code: 3 }) } }), /tiempo/);
  await assert.rejects(browserPosition({}), /no dispone/);
});
test("anonymous statistics use each question denominator and shared CSV schema", () => {
  const stats = { surveyId: "satisfaccion-v1", total: 99, questions: { usability: { 1: 1, 5: 3 }, foundInformation: { si: 2, no: 1 } } };
  const rows = surveyStatisticRows(stats);
  assert.equal(rows.find(row => row.question === "usability" && row.value === "5").percentage, "75.00");
  assert.equal(rows.find(row => row.question === "foundInformation" && row.value === "si").percentage, "66.67");
  assert.equal(rows.find(row => row.question === "design").percentage, "0.00");
  assert.equal(surveyStatisticsCsv(stats).split("\r\n")[0], "surveyId,question,value,count,percentage");
  assert.equal(surveyStatisticsCsv(stats).split("\r\n").length, 19);
});
test("push click permits only same-origin public destinations", async () => {
  const handlers = {}, notifications = [], opened = [];
  const self = { location: { origin: "https://promoweapp.test" }, addEventListener: (name, handler) => { handlers[name] = handler; }, registration: { showNotification: async (title, options) => notifications.push({ title, ...options }) }, clients: { matchAll: async () => [], openWindow: async value => opened.push(value) } };
  vm.runInNewContext(fs.readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"), { self, URL });
  let work;
  handlers.push({ data: { json: () => ({ title: "Ensayo", body: "Novedad", data: { path: "https://attacker.test/private" } }) }, waitUntil: promise => { work = promise; } });
  await work; assert.equal(notifications[0].data.url, "https://promoweapp.test/avisos");
  handlers.notificationclick({ notification: { close() {}, data: { url: "https://promoweapp.test/eventos" } }, waitUntil: promise => { work = promise; } });
  await work; assert.deepEqual(opened, ["https://promoweapp.test/eventos"]);
});
