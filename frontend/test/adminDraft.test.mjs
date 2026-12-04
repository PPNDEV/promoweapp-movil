import test from "node:test";
import assert from "node:assert/strict";
import { normalizeAdminDraft } from "../src/lib/adminDraft.js";

const fields = [{ name: "rutas", type: "list", item: [
  { name: "id", type: "text" }, { name: "titulo", type: "text" },
  { name: "descripcion", type: "textarea" },
] }, { name: "consejos", type: "list", item: [{ name: "titulo", type: "text" }] }];

test("rutas vacías recuperadas como objeto permiten añadir sin excepción", () => {
  const draft = normalizeAdminDraft({ rutas: {} }, fields);
  const withNewRoute = [...draft.rutas, { id: "nueva", titulo: "Ruta de prueba" }];
  assert.equal(withNewRoute.length, 1);
  assert.deepEqual(draft.consejos, []);
});

test("listas con claves conservan ID, contenido y orden sin modificar el origen", () => {
  const source = { rutas: { machala: { titulo: "Desde Machala" }, puerto: { id: "estable", titulo: "Puerto" } } };
  const draft = normalizeAdminDraft(source, fields);
  assert.deepEqual(draft.rutas.map(({ id }) => id), ["machala", "estable"]);
  draft.rutas[0].titulo = "Borrador";
  assert.equal(source.rutas.machala.titulo, "Desde Machala");
});

test("registros únicos y consejos antiguos de texto se conservan como elementos", () => {
  const draft = normalizeAdminDraft({ rutas: { titulo: "Única ruta" }, consejos: ["Usa protección solar"] }, fields);
  assert.equal(draft.rutas[0].titulo, "Única ruta");
  assert.equal(draft.consejos[0].titulo, "Usa protección solar");
});

test("normalización recursiva mantiene galerías y datos ajenos al formulario", () => {
  const draft = normalizeAdminDraft({ bloque: { fotos: { primera: "https://example.com/a.png" } }, extra: "conservar" }, [
    { name: "bloque", type: "object", fields: [{ name: "fotos", type: "gallery" }] },
  ]);
  assert.deepEqual(draft.bloque.fotos, ["https://example.com/a.png"]);
  assert.equal(draft.extra, "conservar");
});
