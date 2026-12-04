import test from "node:test";
import assert from "node:assert/strict";
import { publishedCatalogSummary, validEventDate, eventDateLabel, eventTitle } from "../src/lib/dashboardContent.js";

test("catálogo cuenta todos los tipos y evita repetir el mismo ID migrado", () => {
  const result = publishedCatalogSummary([
    { id: "cultural", contentType: "eventos", origin: "editorial" },
    { id: "cultural", contentType: "eventos", origin: "listing" },
    { id: "isla", contentType: "destinos" },
    { id: "paquete", contentType: "paquetes" },
    { id: "ruta", contentType: "comoLlegar" },
    { id: "articulo", contentType: "blog" },
    { id: "oculto", contentType: "eventos", active: false },
  ]);
  assert.equal(result.total, 5);
  assert.deepEqual(result.byType, { eventos: 1, destinos: 1, paquetes: 1, comoLlegar: 1, blog: 1 });
});

test("manifestaciones culturales sin fecha conservan título y una fecha clara", () => {
  assert.equal(eventTitle({ title: "Fiestas religiosas" }), "Fiestas religiosas");
  assert.equal(eventTitle({ categoria: "Cultura" }), "Cultura");
  assert.equal(eventDateLabel({ title: "Fiestas religiosas" }), "Sin fecha programada");
  assert.equal(eventDateLabel({ fecha: "No definida" }), "Sin fecha programada");
});

test("fecha inválida o imposible no muestra Invalid Date; date alternativo funciona", () => {
  assert.equal(validEventDate({ fecha: "2026-02-30" }), null);
  assert.ok(validEventDate({ fecha: "No definida", date: "2026-12-15" }) instanceof Date);
  assert.notEqual(eventDateLabel({ date: "2026-12-15" }), "Sin fecha programada");
});
