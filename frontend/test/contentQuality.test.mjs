import test from "node:test";
import assert from "node:assert/strict";
import { buildContentQualityReport, filterContentQuality } from "../src/lib/contentQuality.js";

const knownDescription = "Recorridos guiados por las islas y zonas naturales del archipiélago.";
const photo = "https://firebasestorage.googleapis.com/v0/b/example/o/photo.jpg?alt=media";
const complete = (id, extra = {}) => ({ id, nombre: "Restaurante El Puerto", descripcion: knownDescription, imagen: photo, lat: -3.2, lng: -80.2, contacto: { telefono: "+593 000 000 000" }, ...extra });
const issues = row => row.issues.map(issue => issue.code);

test("extrae fichas anidadas, arrays y mapas RTDB sin contar encabezados ni configuración", () => {
  const report = buildContentQualityReport({
    actividades: { titulo: "Encabezado de la sección", listado: { keyA: complete("a"), keyB: null } },
    hospedajes: { descripcion: "Introducción", jambeli: [complete("h")], tarifas: [{ tipo: "Doble", tarifa: "20" }] },
    floraFauna: { flora: { especies: [complete("f")] }, fauna: { especies: { k: complete("g") } } },
    eventos: { manifestaciones: [complete("e")], patrimonio: { tangible: "Sólo texto de una sección" } },
    blog: { first: complete("b"), translations: { en: { titulo: "Editorial title" } }, metadata: { id: "not-a-post" } },
    siteSettings: { place: { nombre: "Configuración" } },
  });
  assert.equal(report.total, 6);
  assert.deepEqual(report.rows.map(row => row.id).sort(), ["a", "b", "e", "f", "g", "h"]);
  assert.equal(report.rows.find(row => row.id === "h").context, "Jambelí");
  assert.equal(report.rows.find(row => row.id === "a").path, "listado / keyA");
});

test("acepta una ficha raíz y listas planas heredadas, incluidas fichas sin título", () => {
  const report = buildContentQualityReport({ destinos: complete("root"), galeria: [{ id: "untitled", imagen: photo }, null] });
  assert.equal(report.total, 2);
  assert.deepEqual(issues(report.rows.find(row => row.id === "untitled")), ["titulo"]);
});

test("no duplica un ID migrado a listings y conserva registros con el mismo ID de otro módulo", () => {
  const report = buildContentQualityReport({ destinos: { listado: [complete("same")] }, blog: [complete("same")] }, {
    destinos: { same: complete("same"), another: complete("other") },
  });
  assert.equal(report.total, 3);
  assert.equal(report.rows.find(row => row.nodeKey === "destinos" && row.id === "same").origin, "editorial");
  assert.equal(report.rows.find(row => row.id === "other").origin, "listing");
});

test("omite contenido oculto por defecto y permite revisarlo explícitamente", () => {
  const sections = { blog: [complete("a", { active: false }), complete("b", { estado: "borrador" }), complete("c")] };
  assert.equal(buildContentQualityReport(sections).total, 1);
  const report = buildContentQualityReport(sections, {}, { includeHidden: true });
  assert.equal(report.total, 3);
  assert.equal(report.rows.filter(row => !row.published).length, 2);
});

test("los requisitos se ajustan al tipo: consejos sin fotografía, especies sin contacto ni punto fijo", () => {
  const report = buildContentQualityReport({
    comoLlegar: { consejos: [{ id: "tip", titulo: "Viaja temprano", descripcion: knownDescription }] },
    floraFauna: { fauna: { especies: [{ id: "bird", nombre: "Larus dominicanus", contenido: knownDescription, imagen: photo }] } },
    galeria: [{ id: "image", titulo: "Puerto de Jambelí", imagen: photo }],
  });
  assert.equal(report.total, 3);
  assert.equal(report.incomplete.length, 0);
});

test("transporte requiere recorrido pero no fotografía ni contacto que su formulario no ofrece", () => {
  const report = buildContentQualityReport({ cooperativas: { jambeli: [{ id: "boat", nombre: "Cooperativa", ruta: "Puerto Bolívar a Jambelí" }] } });
  assert.deepEqual(issues(report.rows[0]), []);
  assert.equal(report.rows[0].editHref, "/admin/transporte");
  const incomplete = buildContentQualityReport({ cooperativas: { jambeli: [{ id: "boat", nombre: "Cooperativa", descripcion: knownDescription }] } });
  assert.deepEqual(issues(incomplete.rows[0]), ["ubicacion"]);
});

test("coordenadas vacías no se convierten en cero; coordenadas parciales y fuera de rango se avisan", () => {
  const report = buildContentQualityReport({ destinos: [
    complete("empty", { lat: "", lng: "" }),
    complete("valid-zero", { lat: 0, lng: 0 }),
    complete("bad", { lat: 91, lng: -180 }),
  ], eventos: [complete("partial", { lat: null })] });
  assert.ok(issues(report.rows.find(row => row.id === "empty")).includes("coordenadas"));
  assert.ok(!issues(report.rows.find(row => row.id === "valid-zero")).includes("coordenadas"));
  assert.ok(issues(report.rows.find(row => row.id === "bad")).includes("coordenadas"));
  assert.ok(issues(report.rows.find(row => row.id === "partial")).includes("coordenadas"));
});

test("contacto anidado cuenta; una dirección sin teléfono o correo no sustituye el contacto", () => {
  const report = buildContentQualityReport({ gastronomia: { jambeli: [
    complete("telephone"),
    complete("address", { contacto: { direccion: "Calle principal" } }),
    complete("email", { contacto: {}, email: "info@example.test" }),
  ] } });
  assert.ok(!issues(report.rows.find(row => row.id === "telephone")).includes("contacto"));
  assert.ok(issues(report.rows.find(row => row.id === "address")).includes("contacto"));
  assert.ok(!issues(report.rows.find(row => row.id === "email")).includes("contacto"));
});

test("hospedaje no exige coordenadas opcionales pero avisa si el par introducido está incompleto", () => {
  const report = buildContentQualityReport({ hospedajes: { jambeli: [
    complete("optional", { lat: "", lng: "", mapsUrl: "https://maps.app.goo.gl/abc" }),
    complete("partial", { lat: -3.25, lng: "" }),
  ] } });
  assert.ok(!issues(report.rows.find(row => row.id === "optional")).includes("coordenadas"));
  assert.ok(issues(report.rows.find(row => row.id === "partial")).includes("coordenadas"));
});

test("traducciones conocidas y HTML conocido no generan falsos avisos ni se exigen nombres traducidos", () => {
  const report = buildContentQualityReport({ blog: [complete("known"), complete("html", { nombre: "Un nombre propio nuevo", descripcion: `<p>${knownDescription}</p>` })] });
  for (const row of report.rows) assert.ok(!issues(row).some(code => code.startsWith("traduccion")));
});

test("texto nuevo requiere traducción por idioma; una copia española desconocida no cuenta como inglés", () => {
  const description = "Descripción inédita de un recorrido nuevo.";
  const report = buildContentQualityReport({ blog: [
    complete("new", { descripcion: description }),
    complete("en-only", { descripcion: description, translations: { en: { descripcion: "A new tour description." } } }),
    complete("copied", { descripcion: description, translations: { en: { descripcion: description } } }),
  ] });
  assert.deepEqual(issues(report.rows.find(row => row.id === "new")), ["traduccion_en", "traduccion_pt"]);
  assert.deepEqual(issues(report.rows.find(row => row.id === "en-only")), ["traduccion_pt"]);
  assert.deepEqual(issues(report.rows.find(row => row.id === "copied")), ["traduccion_en", "traduccion_pt"]);
});

test("usa el texto español del CMS, detecta descripción vacía y no modifica las fuentes", () => {
  const sections = { blog: [complete("custom", { translations: { es: { descripcion: "Texto editorial español nuevo." }, en: { descripcion: "New English editorial text." }, pt: { descripcion: "Novo texto editorial em português." } } }), complete("blank", { descripcion: "<p>&nbsp;</p>", imagen: "" })] };
  const before = JSON.stringify(sections);
  const report = buildContentQualityReport(sections);
  assert.deepEqual(issues(report.rows.find(row => row.id === "custom")), []);
  assert.deepEqual(issues(report.rows.find(row => row.id === "blank")), ["foto", "descripcion"]);
  assert.equal(JSON.stringify(sections), before);
});

test("excluye sólo las fuentes fallidas y mantiene los resultados de las fuentes cargadas", () => {
  const report = buildContentQualityReport({ destinos: [complete("failed")], blog: [complete("ok")] }, { destinos: [complete("listing")] }, { excludedPaths: ["content/destinos"] });
  assert.equal(report.total, 2);
  assert.ok(!report.rows.some(row => row.id === "failed"));
});

test("filtros combinan motivo, sección y búsqueda sin acentos; resumen cuenta fichas y datos por separado", () => {
  const report = buildContentQualityReport({
    gastronomia: { jambeli: [complete("missing", { nombre: "Café del Puerto", imagen: "", contacto: "" }), complete("done")] },
    destinos: [complete("place", { imagen: "" })],
  });
  assert.equal(report.total, 3);
  assert.equal(report.incomplete.length, 2);
  assert.equal(report.complete, 1);
  assert.equal(report.issueCount, 3);
  assert.equal(report.byReason.foto, 2);
  const filtered = filterContentQuality(report.incomplete, { module: "gastronomia", reason: "foto", query: "cafe" });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, "missing");
  assert.equal(filterContentQuality(report.incomplete, { query: "no existe" }).length, 0);
});
