const test = require("node:test");
const assert = require("node:assert/strict");
const { moderateReview } = require("../src/lib/reviewModeration");

function fixture() {
  const docs = new Map([["resenas_turisticas/review-qa", { estado: "pendiente", calificacion: 5 }]]);
  let serial = Promise.resolve();
  let nextId = 0;
  const db = {
    collection: collection => ({ doc: (id = `audit-${++nextId}`) => ({ path: `${collection}/${id}` }) }),
    runTransaction: callback => {
      const result = serial.then(async () => {
        const pending = new Map();
        const output = await callback({
          get: async ref => ({ exists: docs.has(ref.path), data: () => docs.get(ref.path) }),
          set: (ref, value) => pending.set(ref.path, value),
          update: (ref, value) => pending.set(ref.path, { ...docs.get(ref.path), ...value }),
        });
        for (const [key, value] of pending) docs.set(key, value);
        return output;
      });
      serial = result.catch(() => undefined);
      return result;
    },
  };
  return { db, docs };
}
const moderate = (f, data = {}) => moderateReview({
  db: f.db, FieldValue: { serverTimestamp: () => "SERVER_TIMESTAMP" },
  id: "review-qa", actorUid: "admin-qa", estado: "rechazada", reason: "Falta un detalle verificable", ...data,
});

test("la razón de rechazo y la auditoría son privadas y atómicas", async () => {
  const f = fixture();
  await assert.rejects(moderate(f, { reason: " " }), { code: "invalid-argument" });
  assert.equal(f.docs.size, 1);
  await moderate(f);
  assert.deepEqual(f.docs.get("resenas_turisticas/review-qa"), { estado: "rechazada", calificacion: 5 });
  assert.equal(f.docs.get("reviewModeration/review-qa").reason, "Falta un detalle verificable");
  assert.equal([...f.docs.keys()].filter(key => key.startsWith("adminAudit/")).length, 1);
});

test("doble clic no duplica auditoría y las decisiones contrarias requieren refrescar", async () => {
  const f = fixture();
  const results = await Promise.allSettled([
    moderate(f), moderate(f), moderate(f, { estado: "aprobada", reason: "", expectedEstado: "pendiente" }),
  ]);
  assert.equal(results.filter(result => result.status === "fulfilled").length, 2);
  assert.equal(results.find(result => result.status === "rejected").reason.code, "aborted");
  assert.equal([...f.docs.keys()].filter(key => key.startsWith("adminAudit/")).length, 1);
  await moderate(f, { estado: "aprobada", reason: "", expectedEstado: "rechazada" });
  assert.equal(f.docs.get("resenas_turisticas/review-qa").estado, "aprobada");
  assert.equal(f.docs.get("reviewModeration/review-qa").reason, "");
});
