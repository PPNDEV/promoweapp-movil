import test from "node:test";
import assert from "node:assert/strict";
import { buildReviewPayload } from "../src/lib/reviewContract.js";
import { parseReviewContext, resolveReviewContext, reviewTargets, reviewTargetKey } from "../src/lib/reviewContext.js";

const form = { nombre: "Visitante de prueba", cedula: "1104680135", tipoObjetivo: "atractivo", calificacion: 5, opinion: "La visita de prueba fue muy agradable." };
const target = { id: "actividad-prueba", nombre: "Actividad sin ubicación" };

test("atractivo sin isla requiere selección de una zona publicada", () => {
  assert.equal(buildReviewPayload(form, target, ["Jambelí"]).error, "missing-island");
  assert.equal(buildReviewPayload({ ...form, isla: "Inventada" }, target, ["Jambelí"]).error, "missing-island");
});

test("selección de isla completa el contrato antes de enviar una reseña válida", () => {
  const result = buildReviewPayload({ ...form, isla: "Jambelí" }, target, ["Jambelí"]);
  assert.equal(result.error, undefined);
  assert.equal(result.payload.isla, "Jambelí");
  assert.equal(result.payload.objetivoId, target.id);
});

test("metadatos publicados del objetivo conservan prioridad", () => {
  const result = buildReviewPayload({ ...form, isla: "Costa Rica" }, { ...target, isla: "Jambelí" }, ["Costa Rica"]);
  assert.equal(result.payload.isla, "Jambelí");
});

test("datos inválidos siguen rechazándose aunque exista isla", () => {
  assert.equal(buildReviewPayload({ ...form, cedula: "0000000000", isla: "Jambelí" }, target, ["Jambelí"]).error, "invalid-payload");
  assert.equal(buildReviewPayload({ ...form, calificacion: 6, isla: "Jambelí" }, target, ["Jambelí"]).error, "invalid-payload");
  assert.equal(buildReviewPayload({ ...form, opinion: "Corta", isla: "Jambelí" }, target, ["Jambelí"]).error, "invalid-payload");
});
const cafeId = "web-df15df5c-0c42-4254-ae03-214dcc91c374";
const catalog = { gastronomia: [{ id: cafeId, title: "Café de ensayo", island: "Jambelí", active: true }], hospedajes: [{ id: cafeId, title: "Otro alojamiento", island: "Costa Rica", active: true }] };
test("detail review query resolves stable public ID to the same establishment and island", () => {
  const context = resolveReviewContext(`?contentId=${cafeId}&contentType=gastronomia`, catalog);
  assert.equal(context.valid, true); assert.equal(context.target.id, cafeId); assert.equal(context.target.nombre, "Café de ensayo");
  assert.equal(context.target.tipoObjetivo, "establecimiento"); assert.equal(context.target.isla, "Jambelí");
  const submitted = buildReviewPayload({ ...form, tipoObjetivo: context.target.tipoObjetivo }, context.target);
  assert.equal(submitted.payload.objetivoId, cafeId); assert.equal(submitted.payload.tipoObjetivo, "establecimiento");
});
test("unknown, inactive, ambiguous and arbitrary URL targets never become review objectives", () => {
  assert.equal(resolveReviewContext("?contentId=missing&contentType=gastronomia", catalog).target, undefined);
  assert.equal(resolveReviewContext(`?contentId=${cafeId}&contentType=gastronomia`, { gastronomia: [{ ...catalog.gastronomia[0], active: false }] }).valid, false);
  assert.equal(parseReviewContext(`?contentId=${cafeId}&contentType=establecimiento`).valid, false);
  assert.equal(parseReviewContext(`?contentId=${cafeId}&contentId=other&contentType=gastronomia`).valid, false);
  assert.equal(parseReviewContext("?contentId=../other&contentType=gastronomia").valid, false);
});
test("module aliases match mobile review type without changing IDs or crossing categories", () => {
  const lodging = resolveReviewContext(`?contentId=${cafeId}&contentType=hospedaje`, catalog);
  assert.equal(lodging.target.nombre, "Otro alojamiento"); assert.equal(lodging.target.moduleKey, "hospedajes");
  const activity = resolveReviewContext("?contentId=nature-1&contentType=flora-fauna", { floraFauna: [{ id: "nature-1", nombre: "Manglar", isla: "Jambelí" }] });
  assert.equal(activity.target.tipoObjetivo, "atractivo"); assert.equal(activity.target.id, "nature-1");
  assert.notEqual(reviewTargetKey(lodging.target), reviewTargetKey(resolveReviewContext(`?contentId=${cafeId}&contentType=gastronomia`, catalog).target));
});
test("manual targets come only from active catalogue and reject mismatched review types", () => {
  const targets = reviewTargets(catalog); assert.ok(targets.some(target => target.tipoObjetivo === "isla"));
  const cafe = targets.find(target => target.moduleKey === "gastronomia");
  assert.equal(buildReviewPayload({ ...form, tipoObjetivo: "isla" }, cafe).error, "invalid-payload");
  assert.deepEqual(parseReviewContext(""), { requested: false });
});
