import test from "node:test";
import assert from "node:assert/strict";
import { imageStorageKey } from "../src/lib/imageStorageKey.js";

test("reordenar registros no cambia la ruta de imagen del mismo ID", () => {
  const first = { id: "ruta-a", imagen: "a.jpg" };
  const second = { id: "ruta-b", imagen: "b.jpg" };
  const before = imageStorageKey({ rutas: [first, second] }, ["rutas", 1, "imagen"]);
  const after = imageStorageKey({ rutas: [second, first] }, ["rutas", 0, "imagen"]);
  assert.equal(before, after);
  assert.notEqual(before, imageStorageKey({ rutas: [second, first] }, ["rutas", 1, "imagen"]));
});

test("IDs de listas anidadas y campos de imagen distintos conservan namespaces propios", () => {
  const draft = { grupos: [{ id: "grupo", items: [{ id: "uno" }, { id: "dos" }] }] };
  const primary = imageStorageKey(draft, ["grupos", 0, "items", 0, "imagen"]);
  assert.notEqual(primary, imageStorageKey(draft, ["grupos", 0, "items", 1, "imagen"]));
  assert.notEqual(primary, imageStorageKey(draft, ["grupos", 0, "items", 0, "cover"]));
});

test("registros históricos sin ID y fotos de galería reciben namespaces nuevos", () => {
  const draft = { rutas: [{ titulo: "Legado" }], galeria: ["old.jpg"] };
  assert.notEqual(imageStorageKey(draft, ["rutas", 0, "imagen"], () => "new-a"), imageStorageKey(draft, ["rutas", 0, "imagen"], () => "new-b"));
  assert.equal(draft.rutas[0].id, undefined);
  assert.match(imageStorageKey(draft, ["galeria", 0], () => "new-c"), /asset-new-c/);
});

test("rutas largas no colisionan por truncación y caben en el límite Storage", () => {
  const draft = { contenido: [{ id: "long".repeat(25) }, { id: "long".repeat(25) + "different" }] };
  const first = imageStorageKey(draft, ["contenido", 0, "imagen"]);
  const second = imageStorageKey(draft, ["contenido", 1, "imagen"]);
  assert.notEqual(first, second);
  assert.ok(first.length <= 80);
  assert.ok(second.length <= 80);
});
