const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createRequire } = require("node:module");
const {
  contentRevision, contentTarget, commitContent, decodeSnapshot, getPath, setPath,
  pruneHistory, MAX_TARGET_VERSIONS, MAX_TOTAL_VERSIONS, MAX_HISTORY_BYTES,
  encodeSnapshot, assertExpectedRevision, storedSnapshot,
} = require("../src/lib/publicationHistory");

const clone = (value) => JSON.parse(JSON.stringify(value));
const actor = { uid: "admin", name: "Administración de ensayo" };

function rtdbFixture(initial = {}) {
  let root = clone(initial);
  let nextId = 0;
  let queue = Promise.resolve();
  let attempts = 0;
  const snapshot = (value) => ({ val: () => clone(value), exists: () => value !== null });
  const ref = (referencePath = "", filterField, filterValue) => ({
    key: referencePath.split("/").at(-1),
    child: (child) => ref([referencePath, child].filter(Boolean).join("/")),
    push: () => ref([referencePath, `generated-${++nextId}`].filter(Boolean).join("/")),
    orderByChild: field => ref(referencePath, field),
    equalTo: value => ref(referencePath, filterField, value),
    get: async () => {
      const value = referencePath ? getPath(root, referencePath) : root;
      return snapshot(filterField ? Object.fromEntries(Object.entries(value || {}).filter(([, item]) => item?.[filterField] === filterValue)) : value);
    },
    set: async (value) => {
      if (referencePath) setPath(root, referencePath, clone(value));
      else root = clone(value);
    },
    remove: async () => setPath(root, referencePath, null),
    transaction: async (update) => {
      assert.equal(referencePath, "", "all publication/history writes share the root transaction");
      const result = queue.then(() => {
        // RTDB may invoke the callback once with an empty cache before it
        // checks the server. No application side effect may escape that call.
        update(null); attempts += 1;
        const changed = update(clone(root)); attempts += 1;
        if (changed === undefined) return { committed: false, snapshot: snapshot(root) };
        root = clone(changed);
        return { committed: true, snapshot: snapshot(root) };
      });
      queue = result.then(() => undefined, () => undefined);
      return result;
    },
  });
  return { database: { ref }, root: () => clone(root), attempts: () => attempts };
}

function adminFixture(initial = {}) {
  const fixture = rtdbFixture(initial);
  const filename = path.resolve(__dirname, "../src/admin.js");
  const localRequire = createRequire(filename);
  const module = { exports: {} };
  const profile = { active: true, role: "administrador", displayName: actor.name };
  const db = { collection: () => ({ doc: () => ({ get: async () => ({ exists: true, data: () => profile }) }) }) };
  const mockAdmin = { firestore: () => db };
  const context = {
    module, exports: module.exports,
    require: (name) => {
      if (name === "firebase-admin") return mockAdmin;
      if (name === "firebase-functions/logger") return { warn() {}, error() {} };
      if (name === "firebase-functions/v2/https") return { ...localRequire(name), onCall: (options, run) => ({ options, run }) };
      if (name === "./lib/rtdb") return { getRtdb: () => fixture.database };
      if (name === "./lib/audit") return { logAdminAction: async () => {} };
      if (name === "./lib/adminAuth") return {
        ...localRequire(name),
        verifyRole: async (database, uid, roles, token) => {
          const { HttpsError } = localRequire("firebase-functions/v2/https");
          if (!uid) throw new HttpsError("unauthenticated", "Sesión requerida");
          if (!roles.includes(token.role)) throw new HttpsError("permission-denied", "Permiso requerido");
          return token.role;
        },
      };
      return localRequire(name);
    },
  };
  vm.runInNewContext(fs.readFileSync(filename, "utf8"), context, { filename });
  const invoke = (name, data, role = "administrador", uid) => module.exports[name].run({
    auth: { uid: uid || (role === "editor" ? "editor" : "admin"), token: { role, email_verified: true } }, data,
  });
  return { ...fixture, invoke };
}

test("guardar la sección hospedajes valida precio y Maps dentro de la revisión protegida", async () => {
  const original = { jambeli: [{ id: "a", nombre: "Hostal", precio: "Consultar tarifa" }] };
  const fixture = adminFixture({ content: { hospedajes: original } });
  for (const update of [{ precio: -2 }, { mapsUrl: "https://evil.test/" }]) {
    await assert.rejects(fixture.invoke("adminUpsertSection", { nodeKey: "hospedajes", expectedRevision: contentRevision(original), data: { jambeli: [{ ...original.jambeli[0], ...update }] } }), { code: "invalid-argument" });
    assert.deepEqual(fixture.root().content.hospedajes, original);
  }
  const saved = await fixture.invoke("adminUpsertSection", { nodeKey: "hospedajes", expectedRevision: contentRevision(original), data: { jambeli: [{ ...original.jambeli[0], descripcion: "Texto corregido", mapsUrl: "https://www.google.com/maps?q=Jambeli" }] } });
  assert.equal(fixture.root().content.hospedajes.jambeli[0].precio, "Consultar tarifa");
  assert.equal(fixture.root().content.hospedajes.jambeli[0].mapsUrl, "https://www.google.com/maps?q=Jambeli");
  await fixture.invoke("adminUpsertSection", { nodeKey: "hospedajes", expectedRevision: saved.revision, data: { jambeli: [{ ...original.jambeli[0], precio: 0 }] } });
  assert.equal(fixture.root().content.hospedajes.jambeli[0].precio, 0);
});

test("revisión canónica contempla orden, mapas RTDB, null y contenido legacy", () => {
  assert.equal(contentRevision({ z: 1, a: [{ nombre: "Lugar" }, null] }),
    contentRevision({ a: { 0: { nombre: "Lugar" } }, z: 1, empty: {}, absent: null }));
  assert.equal(contentRevision(null), null);
  assert.equal(contentRevision([]), null);
  assert.notEqual(contentRevision({ nombre: "Antes" }), contentRevision({ nombre: "Después" }));
  assert.notEqual(contentRevision(JSON.parse('{"__proto__":{"x":1}}')), contentRevision(null));
  assert.equal(contentRevision({ x: 0 }), contentRevision({ x: 0, empty: null }));
});

test("validación exige revisión explícita y destino acotado a contenido", () => {
  for (const input of [{}, { expectedRevision: undefined }, { expectedRevision: "" }, { expectedRevision: "latest" }]) {
    assert.throws(() => assertExpectedRevision(input), { code: "invalid-argument" });
  }
  assert.equal(assertExpectedRevision({ expectedRevision: null }), null);
  for (const input of [
    null, [],
    { nodeKey: "usersPublic", kind: "section" },
    { nodeKey: "destinos", kind: "listing", id: "../otro" },
    { nodeKey: "destinos", kind: "section", id: "item" },
    { nodeKey: "destinos", kind: "listing", id: "linea\n" },
  ]) assert.throws(() => contentTarget(input), { code: "invalid-argument" });
  const root = {};
  setPath(root, "content/listings/destinos/__proto__", { nombre: "Registro" });
  assert.equal(getPath(root, "content/listings/destinos/__proto__").nombre, "Registro");
  assert.equal({}.nombre, undefined);
});

test("vaciar una sección conserva la eliminación real de RTDB en el historial", async () => {
  const target = contentTarget({ kind: "section", nodeKey: "galeria" });
  const before = [{ id: "foto", url: "foto-publicada" }];
  const fixture = rtdbFixture({ content: { galeria: before } });
  const result = await commitContent({
    database: fixture.database, target, actor, action: "content.section.upsert",
    expectedRevision: contentRevision(before), transform: () => ({ imagenes: [] }),
  });
  assert.equal(result.revision, null);
  assert.equal(getPath(fixture.root(), "content/galeria"), null);
  const [version] = Object.values(fixture.root().contentHistory);
  assert.equal(version.afterExists, false);
  assert.equal(decodeSnapshot(version.afterSnapshot), null);
  assert.deepEqual(decodeSnapshot(version.beforeSnapshot), before);
});

test("snapshots omiten contenedores vacíos sin añadir cambios fantasma a la publicación", async () => {
  const before = {
    descripcionGeneral: "Texto anterior",
    manifestaciones: [{ id: "fiesta", nombre: "Fiesta" }],
  };
  const candidate = {
    descripcionGeneral: "Texto corregido",
    manifestaciones: [{ id: "fiesta", nombre: "Fiesta", galeria: [],
      translations: { es: {}, en: {}, pt: {} } }],
    vacio: {}, ausente: null,
  };
  const fixture = rtdbFixture({ content: { eventos: before } });
  const result = await commitContent({
    database: fixture.database, target: contentTarget({ kind: "section", nodeKey: "eventos" }),
    expectedRevision: contentRevision(before), actor, action: "content.section.upsert", transform: () => candidate,
  });
  const entry = fixture.root().contentHistory[result.versionId];
  const savedBefore = decodeSnapshot(entry.beforeSnapshot);
  const savedAfter = decodeSnapshot(entry.afterSnapshot);
  assert.deepEqual(savedAfter, { ...before, descripcionGeneral: "Texto corregido" });
  assert.deepEqual(savedAfter, fixture.root().content.eventos);
  assert.equal(contentRevision(savedAfter), result.revision);
  assert.deepEqual(savedAfter.manifestaciones, savedBefore.manifestaciones);
  assert.equal(Object.hasOwn(savedAfter.manifestaciones[0], "galeria"), false);
  assert.equal(Object.hasOwn(savedAfter.manifestaciones[0], "translations"), false);
});

test("snapshots reproducen arrays y mapas dispersos como RTDB y normalizan versiones antiguas", () => {
  const zlib = require("node:zlib");
  const candidate = {
    dense: { 0: { nombre: "Uno", galeria: [] }, 1: { nombre: "Dos" } },
    sparse: { 0: "Uno", 9: "Diez" }, empty: { en: {}, pt: [] },
    array: [{ nombre: "Uno", translations: { es: {} } }, null, { nombre: "Tres" }, null],
  };
  const represented = storedSnapshot(candidate);
  assert.equal(Object.getPrototypeOf(represented), Object.prototype, "RTDB SDK persistence requires ordinary objects");
  assert.equal(typeof represented.hasOwnProperty, "function");
  const snapshot = JSON.parse(JSON.stringify(represented));
  assert.deepEqual(snapshot.dense, [{ nombre: "Uno" }, { nombre: "Dos" }]);
  assert.deepEqual(snapshot.sparse, { 0: "Uno", 9: "Diez" });
  assert.deepEqual(snapshot.array, [{ nombre: "Uno" }, null, { nombre: "Tres" }]);
  assert.equal(Object.hasOwn(snapshot, "empty"), false);
  assert.equal(contentRevision(snapshot), contentRevision(candidate));
  const legacyEncoded = zlib.gzipSync(JSON.stringify(candidate)).toString("base64");
  assert.deepEqual(decodeSnapshot(legacyEncoded), snapshot);
});

test("dos escrituras simultáneas: solo una gana y la otra no agrega historia ni pisa datos", async () => {
  const target = contentTarget({ kind: "section", nodeKey: "destinos" });
  const before = [{ id: "one", nombre: "Inicial" }];
  const fixture = rtdbFixture({ content: { destinos: before } });
  const edit = (nombre) => commitContent({ database: fixture.database, target, actor,
    action: "content.section.upsert", expectedRevision: contentRevision(before),
    transform: () => [{ id: "one", nombre }],
  });
  const results = await Promise.allSettled([edit("Primero"), edit("Segundo")]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(results.find((result) => result.status === "rejected").reason.code, "aborted");
  const root = fixture.root();
  assert.equal(root.content.destinos[0].nombre, "Primero");
  assert.equal(Object.keys(root.contentHistory).length, 1);
  const [entry] = Object.values(root.contentHistory);
  assert.deepEqual(decodeSnapshot(entry.beforeSnapshot), before);
  assert.equal(decodeSnapshot(entry.afterSnapshot)[0].nombre, "Primero");
  assert.equal(root.content.contentHistory, undefined);
  assert.ok(fixture.attempts() >= 4);
});

test("la transacción vuelve a validar un destino modificado por una sección padre", async () => {
  const fixture = rtdbFixture({ content: { destinos: { item: { nombre: "Nuevo" } } } });
  await assert.rejects(commitContent({
    database: fixture.database, target: contentTarget({ kind: "collection", nodeKey: "destinos", id: "item" }),
    expectedRevision: contentRevision({ nombre: "Anterior" }), actor, action: "content.delete", transform: () => null,
  }), (error) => error.code === "aborted" && error.details.reason === "content-conflict");
  assert.equal(fixture.root().content.destinos.item.nombre, "Nuevo");
  assert.equal(fixture.root().contentHistory, undefined);
});

test("tamaño y conservación de historial están acotados por destino, total y bytes", () => {
  assert.throws(() => encodeSnapshot({ texto: "x".repeat(1024 * 1024) }), { code: "resource-exhausted" });
  const history = {};
  for (let i = 0; i < 150; i += 1) {
    history[`v${i}`] = { versionId: `v${i}`, targetKey: `section:${i < 50 ? "destinos" : i}`, createdAt: i,
      beforeSnapshot: "", afterSnapshot: "" };
  }
  pruneHistory(history);
  assert.ok(Object.keys(history).length <= MAX_TOTAL_VERSIONS);
  assert.ok(Object.values(history).filter((entry) => entry.targetKey === "section:destinos").length <= MAX_TARGET_VERSIONS);
  const big = {};
  for (let i = 0; i < 30; i += 1) big[`b${i}`] = {
    versionId: `b${i}`, targetKey: `section:${i}`, createdAt: i, beforeSnapshot: "x".repeat(400000), afterSnapshot: "x".repeat(400000),
  };
  pruneHistory(big);
  assert.ok(Buffer.byteLength(JSON.stringify(big)) <= MAX_HISTORY_BYTES);
  assert.ok(big.b29, "latest snapshots retained first");
});

test("secciones crean historial, muestran antes/después y restauran con CAS como nueva versión", async () => {
  const original = { rutas: [{ id: "a", titulo: "Ruta original" }] };
  const fixture = adminFixture({ content: { comoLlegar: original } });
  const target = { kind: "section", nodeKey: "comoLlegar" };
  const state = await fixture.invoke("adminGetContentState", target);
  assert.deepEqual(state.data, original);
  const saved = await fixture.invoke("adminUpsertSection", {
    nodeKey: "comoLlegar", data: { rutas: [{ id: "a", titulo: "Ruta editada" }] }, expectedRevision: state.revision,
  });
  assert.notEqual(saved.revision, state.revision);
  const listed = await fixture.invoke("adminListContentHistory", target);
  assert.equal(listed.entries.length, 1);
  assert.equal(listed.entries[0].actorName, actor.name);
  assert.equal(listed.entries[0].beforeSnapshot, undefined);
  const inspected = await fixture.invoke("adminGetContentVersion", { ...target, versionId: saved.versionId });
  assert.deepEqual(inspected.version.before, original);
  assert.equal(inspected.version.after.rutas[0].titulo, "Ruta editada");
  await assert.rejects(fixture.invoke("adminRestoreContentVersion", {
    ...target, versionId: saved.versionId, expectedRevision: state.revision, restorePoint: "before",
  }), { code: "aborted" });
  const restored = await fixture.invoke("adminRestoreContentVersion", {
    ...target, versionId: saved.versionId, expectedRevision: saved.revision, restorePoint: "before",
  });
  assert.equal(restored.revision, state.revision);
  assert.deepEqual(fixture.root().content.comoLlegar, original);
  assert.equal(Object.keys(fixture.root().contentHistory).length, 2);
  await assert.rejects(fixture.invoke("adminGetContentVersion", {
    kind: "section", nodeKey: "eventos", versionId: saved.versionId,
  }), { code: "not-found" });
});

test("las claves de prototipo no ingresan a una sección publicada ni a su historial", async () => {
  const fixture = adminFixture();
  const data = JSON.parse('{"consejo":"Contenido válido","__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},"prototype":{"polluted":true},"hasOwnProperty":"broken-validator"}');
  const saved = await fixture.invoke("adminUpsertSection", { nodeKey: "comoLlegar", data, expectedRevision: null });
  const stored = getPath(fixture.root(), "content/comoLlegar");
  assert.deepEqual(stored, { consejo: "Contenido válido" });
  const version = await fixture.invoke("adminGetContentVersion", { nodeKey: "comoLlegar", kind: "section", versionId: saved.versionId });
  assert.deepEqual(version.version.after, { consejo: "Contenido válido" });
  assert.equal({}.polluted, undefined);
});

test("editar/reordenar una sección conserva imágenes externas legacy sólo en la misma identidad y campo", async () => {
  const external = "https://grandhotelmachala.com/legacy/foto.jpg";
  const original = [
    { id: "legacy-playa", titulo: "Playa", url: external },
    { id: "cabana", titulo: "Cabañita" },
  ];
  const fixture = adminFixture({ content: { galeria: original } });
  const edited = [
    { id: "cabana", titulo: "Cabañita corregida" },
    { id: "legacy-playa", titulo: "Playa", url: external },
  ];
  const saved = await fixture.invoke("adminUpsertSection", {
    nodeKey: "galeria", data: edited, expectedRevision: contentRevision(original),
  });
  assert.deepEqual(fixture.root().content.galeria, edited);
  const version = await fixture.invoke("adminGetContentVersion", { kind: "section", nodeKey: "galeria", versionId: saved.versionId });
  assert.deepEqual(version.version.before, original);
  assert.deepEqual(version.version.after, edited);

  for (const data of [
    [{ ...edited[0] }, { ...edited[1], url: "https://otra.example/nueva.jpg" }],
    [{ ...edited[0], url: external }, { ...edited[1] }],
    [{ ...edited[0] }, { ...edited[1], id: "otra-identidad" }],
    [{ ...edited[0] }, { ...edited[1], imagen: external }],
  ]) {
    const beforeRejected = fixture.root();
    await assert.rejects(fixture.invoke("adminUpsertSection", {
      nodeKey: "galeria", data, expectedRevision: saved.revision,
    }), { code: "invalid-argument" });
    assert.deepEqual(fixture.root(), beforeRejected, "rejected URL must not modify content or history");
  }
  const restored = await fixture.invoke("adminRestoreContentVersion", {
    kind: "section", nodeKey: "galeria", versionId: saved.versionId, restorePoint: "before", expectedRevision: saved.revision,
  });
  assert.equal(restored.revision, contentRevision(original));
  assert.deepEqual(fixture.root().content.galeria, original);
});

test("una URL legacy sin ID sólo permanece si la fila completa conserva su posición y valor", async () => {
  const external = "https://legacy.example/foto.jpg";
  const original = [{ titulo: "Sin ID", url: external }, { titulo: "Editable" }];
  const fixture = adminFixture({ content: { galeria: original } });
  const saved = await fixture.invoke("adminUpsertSection", {
    nodeKey: "galeria", data: [original[0], { titulo: "Editado" }], expectedRevision: contentRevision(original),
  });
  for (const data of [
    [{ titulo: "Otro", url: external }, { titulo: "Editado" }],
    [{ titulo: "Editado" }, original[0]],
  ]) {
    await assert.rejects(fixture.invoke("adminUpsertSection", { nodeKey: "galeria", data, expectedRevision: saved.revision }), { code: "invalid-argument" });
  }
  assert.equal(fixture.root().content.galeria[0].titulo, "Sin ID");
  assert.equal(Object.keys(fixture.root().contentHistory).length, 1);
});

test("creación y eliminación conservan ambas imágenes y restauración recupera eliminados", async () => {
  const fixture = adminFixture();
  const created = await fixture.invoke("adminUpsertContent", {
    nodeKey: "destinos", kind: "listing", itemData: { nombre: "Destino nuevo" }, expectedRevision: null,
  });
  const target = { nodeKey: "destinos", kind: "listing", id: created.id };
  const published = fixture.root().content.listings.destinos[created.id];
  assert.equal(published.nombre, "Destino nuevo");
  assert.equal(created.revision, contentRevision(published));
  const deleted = await fixture.invoke("adminDeleteContent", { ...target, expectedRevision: created.revision });
  assert.equal(deleted.revision, null);
  assert.equal(getPath(fixture.root(), `content/listings/destinos/${created.id}`), null);
  await fixture.invoke("adminRestoreContentVersion", {
    ...target, versionId: deleted.versionId, restorePoint: "before", expectedRevision: null,
  });
  assert.deepEqual(getPath(fixture.root(), `content/listings/destinos/${created.id}`), published);
  assert.equal(Object.keys(fixture.root().contentHistory).length, 3);
});

test("editores no consultan historia ni secciones y la aprobación rechaza una base antigua", async () => {
  const original = { id: "a", nombre: "Publicación inicial", ownerUid: "editor" };
  const fixture = adminFixture({ content: { listings: { destinos: { a: original } } } });
  const target = { kind: "listing", nodeKey: "destinos", id: "a" };
  await fixture.invoke("adminUpsertContent", {
    ...target, itemData: { nombre: "Propuesta del editor" }, expectedRevision: contentRevision(original),
  }, "editor");
  const pendingId = Object.keys(fixture.root().contentPending)[0];
  assert.equal(fixture.root().contentPending[pendingId].baseRevision, contentRevision(original));
  const changed = await fixture.invoke("adminUpsertContent", {
    ...target, itemData: { nombre: "Cambio administrativo" }, expectedRevision: contentRevision(original),
  });
  await assert.rejects(fixture.invoke("aprobarPublicacion", {
    pendingId, expectedRevision: changed.revision,
  }), (error) => error.code === "aborted" && error.details.reason === "pending-content-conflict");
  assert.equal(getPath(fixture.root(), "content/listings/destinos/a").nombre, "Cambio administrativo");
  assert.ok(fixture.root().contentPending[pendingId]);
  for (const name of ["adminListContentHistory", "adminGetContentVersion", "adminRestoreContentVersion"]) {
    await assert.rejects(fixture.invoke(name, target, "editor"), { code: "permission-denied" });
  }
  await assert.rejects(fixture.invoke("adminGetContentState", { kind: "section", nodeKey: "destinos" }, "editor"), { code: "permission-denied" });
});

test("aprobar publica con historia y elimina el pendiente en la misma transacción", async () => {
  const fixture = adminFixture();
  const pending = await fixture.invoke("adminUpsertContent", {
    kind: "listing", nodeKey: "destinos", itemData: { nombre: "Nuevo del editor" }, expectedRevision: null,
  }, "editor");
  const pendingId = Object.keys(fixture.root().contentPending)[0];
  const approved = await fixture.invoke("aprobarPublicacion", { pendingId, expectedRevision: null });
  assert.equal(getPath(fixture.root(), `contentPending/${pendingId}`), null);
  const value = getPath(fixture.root(), `content/listings/destinos/${pending.id}`);
  assert.equal(value.ownerUid, "editor");
  assert.equal(approved.revision, contentRevision(value));
  assert.equal(Object.values(fixture.root().contentHistory)[0].action, "content.approve");
});

test("recibo consultable y listado filtrado/paginado aíslan los envíos de cada editor", async () => {
  const fixture = adminFixture();
  const create = (suffix, uid = "editor") => fixture.invoke("adminUpsertContent", {
    kind: "listing", nodeKey: "hospedajes", id: `qa-${uid}-${suffix}`,
    itemData: { nombre: `Publicación ficticia ${suffix}` }, expectedRevision: null,
    submissionId: `qa-submission-${suffix.padStart(8, "0")}`,
  }, "editor", uid);
  const first = await create("1");
  const second = await create("2");
  const third = await create("3");
  const other = await create("1", "otro-editor");
  await fixture.invoke("rechazarPublicacion", { pendingId: first.pendingId, reason: "Completa la descripción." });
  await fixture.invoke("aprobarPublicacion", { pendingId: second.pendingId, expectedRevision: null });
  const listed = await fixture.invoke("editorListSubmissions", { limit: 2 }, "editor");
  assert.equal(listed.entries.length, 2);
  assert.ok(listed.nextCursor);
  const next = await fixture.invoke("editorListSubmissions", { limit: 2, cursor: listed.nextCursor }, "editor");
  const ids = [...listed.entries, ...next.entries].map(entry => entry.pendingId);
  assert.equal(new Set(ids).size, 3);
  assert.equal(ids.includes(other.pendingId), false);
  assert.equal(next.nextCursor, null);
  const rejected = await fixture.invoke("editorListSubmissions", { estado: "rechazado" }, "editor");
  assert.equal(rejected.entries.length, 1);
  assert.equal(rejected.entries[0].reason, "Completa la descripción.");
  const receipt = await fixture.invoke("editorGetSubmission", { submissionId: "qa-submission-00000002" }, "editor");
  assert.equal(receipt.receipt.estado, "aprobado");
  assert.equal(receipt.receipt.targetId, second.targetId);
  await assert.rejects(fixture.invoke("editorGetSubmission", { pendingId: other.pendingId }, "editor"), { code: "not-found" });
  await assert.rejects(fixture.invoke("editorListSubmissions", { limit: 21 }, "editor"), { code: "invalid-argument" });
  await assert.rejects(fixture.invoke("editorListSubmissions", {}, "visualizador"), { code: "permission-denied" });
  await assert.rejects(fixture.invoke("adminDeleteContent", { kind: "listing", nodeKey: "hospedajes", id: second.id, expectedRevision: receipt.receipt.revision }, "editor"), { code: "permission-denied" });
  assert.equal(third.estado, "pendiente");
});
