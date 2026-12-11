const test = require("node:test");
const assert = require("node:assert/strict");
const {
  submitEditorListing, decideEditorSubmission, submissionKey, adoptLegacySubmissions,
} = require("../src/lib/editorialSubmissions");
const { contentRevision, getPath, setPath, decodeSnapshot } = require("../src/lib/publicationHistory");
const { projectEditorSubmission } = require("../src/lib/editorialProjection");

const copy = value => JSON.parse(JSON.stringify(value));
const editor = "editor-a";
const actor = { uid: "admin-a", name: "Administración ficticia" };
const draftId = "draft-web-00000001";

function fixture(initial = {}) {
  let root = copy(initial);
  let serial = Promise.resolve();
  let failNext = false;
  const snapshot = value => ({ val: () => copy(value), exists: () => value !== null });
  const database = { ref: (path = "") => ({
    get: async () => snapshot(path ? getPath(root, path) : root),
    transaction: async update => {
      assert.equal(path, "");
      const pending = serial.then(() => {
        update(null);
        const result = update(copy(root));
        if (failNext) { failNext = false; throw new Error("simulated interruption before commit"); }
        if (result === undefined) return { committed: false, snapshot: snapshot(root) };
        root = copy(result);
        return { committed: true, snapshot: snapshot(root) };
      });
      serial = pending.catch(() => undefined);
      return pending;
    },
  }) };
  return { database, root: () => copy(root), interruptNext: () => { failNext = true; } };
}

const submit = (f, input = {}) => submitEditorListing({
  database: f.database, uid: editor, kind: "listing", nodeKey: "hospedajes", id: "hostal-qa",
  payload: { nombre: "Hostal ficticio", imagen: "https://firebasestorage.googleapis.com/v0/b/demo-promoweapp.appspot.com/o/cms%2Feditor-a%2Ffoto.jpg?alt=media" },
  submissionId: draftId, expectedRevision: null, hasExpectedRevision: true, ...input,
});
const decide = (f, pendingId, input = {}) => decideEditorSubmission({
  database: f.database, pendingId, actor, decision: "approve", expectedRevision: null, hasExpectedRevision: true, ...input,
});

test("compatibilidad móvil: una creación sin expectedRevision recibe un recibo durable verificable", async () => {
  const f = fixture();
  const result = await submit(f, { hasExpectedRevision: false, expectedRevision: undefined });
  assert.equal(result.receipt.durable, true);
  assert.equal(result.receipt.receiptVersion, 1);
  assert.equal(result.receipt.submissionId, draftId);
  assert.equal(result.receipt.pendingId, submissionKey(editor, draftId));
  assert.equal(result.receipt.id, "hostal-qa");
  assert.equal(result.receipt.targetId, "hostal-qa");
  assert.equal(result.receipt.estado, "pendiente");
  assert.equal(f.root().content, undefined);
  assert.equal(getPath(f.root(), `contentSubmissions/${editor}/${result.receipt.pendingId}`).data.imagen, result.record.data.imagen);
});

test("reintentos concurrentes y respuesta perdida producen una propuesta, un destino y un evento", async () => {
  const f = fixture();
  const results = await Promise.all([submit(f, { id: undefined }), submit(f, { id: undefined })]);
  assert.equal(results[0].receipt.targetId, results[1].receipt.targetId);
  assert.equal(results[0].receipt.pendingId, results[1].receipt.pendingId);
  assert.equal(Object.keys(f.root().contentPending).length, 1);
  assert.equal(Object.keys(f.root().editorialAuditEvents).length, 1);
  const replay = await submit(f, { id: undefined });
  assert.equal(replay.receipt.replayed, true);
  assert.equal(replay.receipt.targetId, results[0].receipt.targetId);
});

test("el mismo identificador no acepta datos o destino diferentes", async () => {
  const f = fixture();
  await submit(f);
  const before = f.root();
  await assert.rejects(submit(f, { payload: { nombre: "Otra propuesta" } }), error => error.code === "already-exists" && error.details.reason === "submission-id-reused");
  await assert.rejects(submit(f, { id: "otro-id" }), { code: "already-exists" });
  assert.deepEqual(f.root(), before);
});

test("una edición exige revisión propia y deja publicada la versión anterior hasta aprobar", async () => {
  const original = { nombre: "Original", ownerUid: editor, id: "hostal-qa", createdAt: 123 };
  const f = fixture({ content: { listings: { hospedajes: { "hostal-qa": original } } } });
  await assert.rejects(submit(f, { hasExpectedRevision: false }), error => error.code === "failed-precondition" && error.details.reason === "revision-required");
  await assert.rejects(submit(f, { uid: "otro-editor" }), { code: "permission-denied" });
  const queued = await submit(f, { expectedRevision: contentRevision(original), payload: { nombre: "Edición propuesta" } });
  assert.deepEqual(getPath(f.root(), "content/listings/hospedajes/hostal-qa"), original);
  const rejected = await decide(f, queued.receipt.pendingId, { decision: "reject", reason: "Corrige el horario." });
  assert.equal(rejected.receipt.reason, "Corrige el horario.");
  assert.deepEqual(getPath(f.root(), "content/listings/hospedajes/hostal-qa"), original);
  assert.equal(getPath(f.root(), `contentPending/${queued.receipt.pendingId}`), null);
  const replay = await submit(f, { expectedRevision: contentRevision(original), payload: { nombre: "Edición propuesta" } });
  assert.equal(replay.receipt.estado, "rechazado");
  assert.equal(replay.receipt.reason, "Corrige el horario.");
  assert.equal(getPath(f.root(), `contentPending/${queued.receipt.pendingId}`), null);
});

test("aprobación atómica, reintento y decisión opuesta: no hay doble publicación ni historia duplicada", async () => {
  const f = fixture();
  const queued = await submit(f);
  const results = await Promise.all([decide(f, queued.receipt.pendingId), decide(f, queued.receipt.pendingId)]);
  assert.equal(results.filter(result => result.receipt.replayed).length, 1);
  const root = f.root();
  const published = getPath(root, "content/listings/hospedajes/hostal-qa");
  assert.equal(published.ownerUid, editor);
  assert.equal(Object.keys(root.contentHistory).length, 1);
  assert.equal(getPath(root, `contentPending/${queued.receipt.pendingId}`), null);
  assert.equal(getPath(root, `contentSubmissions/${editor}/${queued.receipt.pendingId}`).estado, "aprobado");
  await assert.rejects(decide(f, queued.receipt.pendingId, { decision: "reject", reason: "Decisión tardía" }), { code: "failed-precondition" });
  const responseLostReplay = await submit(f);
  assert.equal(responseLostReplay.receipt.estado, "aprobado");
  assert.equal(responseLostReplay.receipt.revision, contentRevision(published));
  assert.equal(Object.keys(f.root().contentHistory).length, 1);
});

test("decisiones concurrentes contrarias: una sola gana y un rechazo nunca deja contenido publicado", async () => {
  const f = fixture();
  const queued = await submit(f);
  const results = await Promise.allSettled([
    decide(f, queued.receipt.pendingId, { decision: "reject", reason: "Faltan datos verificables" }),
    decide(f, queued.receipt.pendingId),
  ]);
  assert.equal(results.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(results.find(result => result.status === "rejected").reason.code, "failed-precondition");
  assert.equal(f.root().content, undefined);
  assert.equal(f.root().contentHistory, undefined);
});

test("una interrupción antes del commit conserva cola y versión pública y permite recuperación", async () => {
  const f = fixture();
  const queued = await submit(f);
  const before = f.root();
  f.interruptNext();
  await assert.rejects(decide(f, queued.receipt.pendingId), /simulated interruption/);
  assert.deepEqual(f.root(), before);
  const recovered = await decide(f, queued.receipt.pendingId);
  assert.equal(recovered.receipt.estado, "aprobado");
  assert.equal(Object.keys(f.root().contentHistory).length, 1);
});

test("ediciones y decisiones vuelven a comparar la base dentro de la transacción", async () => {
  const original = { nombre: "Original", ownerUid: editor, id: "hostal-qa" };
  const f = fixture({ content: { listings: { hospedajes: { "hostal-qa": original } } } });
  const queued = await submit(f, { expectedRevision: contentRevision(original) });
  await f.database.ref().transaction(root => {
    if (!root) return root;
    root.content.listings.hospedajes["hostal-qa"].nombre = "Cambio administrativo";
    return root;
  });
  await assert.rejects(decide(f, queued.receipt.pendingId, { expectedRevision: contentRevision(original) }), error => error.code === "aborted" && error.details.reason === "pending-content-conflict");
  assert.equal(getPath(f.root(), `contentPending/${queued.receipt.pendingId}`).estado, "pendiente");
  assert.equal(getPath(f.root(), "content/listings/hospedajes/hostal-qa").nombre, "Cambio administrativo");
});

test("aprobar una edición conserva la imagen previa en historial y mantiene el ID público", async () => {
  const original = { nombre: "Original", ownerUid: editor, id: "hostal-qa", createdAt: 123, imagen: "imagen-anterior" };
  const f = fixture({ content: { listings: { hospedajes: { "hostal-qa": original } } } });
  const queued = await submit(f, { expectedRevision: contentRevision(original) });
  const approved = await decide(f, queued.receipt.pendingId, { expectedRevision: contentRevision(original) });
  const entry = f.root().contentHistory[approved.receipt.versionId];
  assert.deepEqual(decodeSnapshot(entry.beforeSnapshot), original);
  const current = decodeSnapshot(entry.afterSnapshot);
  assert.equal(current.id, "hostal-qa");
  assert.equal(current.createdAt, 123);
  assert.equal(current.imagen, queued.record.data.imagen);
});

test("rechazar exige un motivo y la recuperación de un lock antiguo no crea decisiones partidas", async () => {
  const pendingId = "old-mobile-pending";
  const f = fixture({ contentPending: { [pendingId]: {
    kind: "listing", nodeKey: "hospedajes", targetId: "hostal-qa", estado: "pendiente",
    ownerUid: editor, data: { nombre: "Recuperación" }, createdAt: 1, moderationDecision: "approve",
  } } });
  await assert.rejects(decide(f, pendingId, { decision: "reject", reason: " " }), { code: "invalid-argument" });
  const result = await decide(f, pendingId);
  assert.equal(result.receipt.estado, "aprobado");
  assert.equal(result.record.moderationDecision, undefined);
  assert.equal(f.root().contentPending[pendingId], undefined);
});

test("historial heredado se adopta por dueño sin eliminar pendientes ni aceptar ediciones sin base", async () => {
  const original = { nombre: "Publicado", ownerUid: editor, id: "hostal-qa" };
  const f = fixture({ content: { listings: { hospedajes: { "hostal-qa": original } } }, contentPending: {
    old: { kind: "listing", nodeKey: "hospedajes", targetId: "hostal-qa", ownerUid: editor, estado: "pendiente", data: { nombre: "Editado" }, createdAt: 1 },
    other: { ownerUid: "otro-editor", estado: "rechazado", data: { nombre: "Privado ajeno" } },
  } });
  await adoptLegacySubmissions({ database: f.database, uid: editor, records: [{ pendingId: "old" }, { pendingId: "other" }] });
  assert.equal(getPath(f.root(), `contentSubmissions/${editor}/old`).estado, "pendiente");
  assert.equal(getPath(f.root(), `contentSubmissions/${editor}/other`), null);
  await assert.rejects(decide(f, "old", { expectedRevision: contentRevision(original) }), error => error.code === "failed-precondition" && error.details.reason === "legacy-rebase-required");
  assert.deepEqual(getPath(f.root(), "content/listings/hospedajes/hostal-qa"), original);
});

test("una proyección demorada nunca reemplaza una decisión por el estado pendiente anterior", async () => {
  const f = fixture();
  const queued = await submit(f);
  const approved = await decide(f, queued.receipt.pendingId);
  let stored;
  const ref = { collection: () => ref, doc: () => ref };
  const db = { collection: () => ref, runTransaction: async callback => callback({
    get: async () => ({ exists: !!stored, data: () => stored }), set: (_, value) => { stored = value; },
  }) };
  await projectEditorSubmission({ db, record: approved.record });
  await projectEditorSubmission({ db, record: queued.record });
  assert.equal(stored.estado, "aprobado");
  assert.equal(stored.receiptRevision, 2);
});

test("la proyección repara el índice administrativo ausente aunque el documento de dueño ya sea idéntico", async () => {
  const f = fixture();
  const queued = await submit(f);
  const approved = await decide(f, queued.receipt.pendingId);
  const documents = new Map();
  const reference = path => ({ path, doc: id => reference(`${path}/${id}`), collection: name => reference(`${path}/${name}`) });
  const writes = [];
  const db = {
    collection: name => reference(name),
    runTransaction: async callback => callback({
      get: async ref => ({ exists: documents.has(ref.path), data: () => documents.get(ref.path) }),
      set: (ref, value) => { documents.set(ref.path, value); writes.push(ref.path); },
    }),
  };
  await projectEditorSubmission({ db, record: approved.record });
  const adminPath = `adminSubmissionIndex/${approved.receipt.pendingId}`;
  const ownerPath = `editorSubmissions/${editor}/submissions/${approved.receipt.pendingId}`;
  assert.equal(documents.get(adminPath).estado, "aprobado");
  documents.delete(adminPath); writes.length = 0;
  await projectEditorSubmission({ db, record: approved.record });
  assert.deepEqual(writes, [adminPath]);
  assert.equal(documents.get(adminPath).receiptRevision, 2);
  documents.delete(adminPath); writes.length = 0;
  await projectEditorSubmission({ db, record: queued.record });
  assert.equal(documents.get(adminPath).estado, "aprobado");
  assert.equal(documents.get(ownerPath).estado, "aprobado");
  assert.deepEqual(writes, [adminPath]);
});
