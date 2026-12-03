const test = require("node:test");
const assert = require("node:assert/strict");
const { deleteSurveyRecord } = require("../src/lib/surveyDeletion");
const { incrementSurveyStats } = require("../src/lib/anonymousSurvey");

const answers = { usability: 5, design: 4, information: 3, foundInformation: "si" };
function fixture(initial) {
  const docs = new Map(Object.entries(initial));
  let serial = Promise.resolve();
  let nextId = 0;
  const db = {
    collection: collection => ({ doc: (id = `audit-${++nextId}`) => ({ path: `${collection}/${id}` }) }),
    runTransaction: callback => {
      const result = serial.then(async () => {
        const pending = new Map();
        const deleted = [];
        const output = await callback({
          get: async ref => ({ exists: docs.has(ref.path), data: () => docs.get(ref.path) }),
          set: (ref, value) => pending.set(ref.path, value),
          update: (ref, value) => pending.set(ref.path, { ...docs.get(ref.path), ...value }),
          delete: ref => deleted.push(ref.path),
        });
        for (const [key, value] of pending) docs.set(key, value);
        for (const key of deleted) docs.delete(key);
        return output;
      });
      serial = result.catch(() => undefined);
      return result;
    },
  };
  return { db, docs };
}
const remove = f => deleteSurveyRecord({ db: f.db, FieldValue: { serverTimestamp: () => "SERVER_TIMESTAMP" }, id: "response-qa", actorUid: "admin-qa" });

test("eliminar una respuesta anónima decrementa sus cuatro contadores y conserva la deduplicación", async () => {
  const stats = incrementSurveyStats(incrementSurveyStats({}, answers), answers);
  const f = fixture({
    "encuestas_satisfaccion/response-qa": { schemaVersion: 2, surveyId: "satisfaccion-v1", answers },
    "surveyStatistics/satisfaccion-v1": stats,
    "surveyDedup/opaque-installation-hash": { surveyId: "satisfaccion-v1", responseId: "response-qa" },
  });
  const result = await remove(f);
  assert.equal(result.success, true);
  assert.equal(f.docs.has("encuestas_satisfaccion/response-qa"), false);
  const after = f.docs.get("surveyStatistics/satisfaccion-v1");
  assert.equal(after.total, 1);
  assert.equal(after.questions.usability["5"], 1);
  assert.equal(after.questions.design["4"], 1);
  assert.equal(after.questions.information["3"], 1);
  assert.equal(after.questions.foundInformation.si, 1);
  assert.equal(f.docs.has("surveyDedup/opaque-installation-hash"), true);
  assert.equal([...f.docs.keys()].filter(key => key.startsWith("adminAudit/")).length, 1);
  assert.equal((await remove(f)).replayed, true);
  assert.equal(f.docs.get("surveyStatistics/satisfaccion-v1").total, 1);
});

test("dos eliminaciones concurrentes de la misma respuesta no producen conteos negativos", async () => {
  const f = fixture({
    "encuestas_satisfaccion/response-qa": { schemaVersion: 2, surveyId: "satisfaccion-v1", answers },
    "surveyStatistics/satisfaccion-v1": incrementSurveyStats({}, answers),
  });
  const results = await Promise.all([remove(f), remove(f)]);
  assert.equal(results.filter(result => result.replayed).length, 1);
  assert.equal(f.docs.get("surveyStatistics/satisfaccion-v1").total, 0);
  assert.equal(f.docs.get("surveyStatistics/satisfaccion-v1").questions.usability["5"], 0);
});

test("contadores inconsistentes impiden el borrado; las respuestas legacy conservan su eliminación", async () => {
  const f = fixture({ "encuestas_satisfaccion/response-qa": { schemaVersion: 2, surveyId: "satisfaccion-v1", answers } });
  await assert.rejects(remove(f), { code: "failed-precondition" });
  assert.equal(f.docs.has("encuestas_satisfaccion/response-qa"), true);
  assert.equal(f.docs.size, 1);
  const legacy = fixture({ "encuestas_satisfaccion/response-qa": { puntuacion: 4, comentarios: "Datos ficticios" } });
  await remove(legacy);
  assert.equal(legacy.docs.has("encuestas_satisfaccion/response-qa"), false);
  assert.equal(legacy.docs.has("surveyStatistics/satisfaccion-v1"), false);
});
