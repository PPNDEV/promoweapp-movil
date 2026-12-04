import test from "node:test";
import assert from "node:assert/strict";
import {
  isPublicationConflict, publicationErrorMessage, publicationAssetKey,
  publicationValueAt, publicationValueWith, publicationItemPath,
  publicationInsertionBase, publicationSectionData,
  syncSpanishEditorialEdits,
  summarizePublicationChanges,
} from "../src/lib/publicationState.js";

test("edición de una imagen anidada preserva hermanos y snapshot original", () => {
  const original = { isla: { fotos: [{ id: "a", titulo: "Original" }, { id: "b", titulo: "Otra" }] }, extra: "Conservar" };
  const updated = publicationValueWith(original, ["isla", "fotos", 0], { id: "a", titulo: "Editada" });
  assert.equal(publicationValueAt(updated, ["isla", "fotos", 0]).titulo, "Editada");
  assert.deepEqual(updated.isla.fotos[1], original.isla.fotos[1]);
  assert.equal(updated.extra, "Conservar");
  assert.equal(original.isla.fotos[0].titulo, "Original");
});

test("eliminación en array mantiene lista válida y eliminación en mapa conserva claves", () => {
  const array = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.deepEqual(publicationValueWith(array, [1], null, true), [{ id: "a" }, { id: "c" }]);
  assert.equal(array.length, 3);
  assert.deepEqual(publicationValueWith({ a: { id: "a" }, b: { id: "b" } }, ["a"], null, true), { b: { id: "b" } });
});

test("reapertura tras conflicto encuentra ID estable después de mover un elemento", () => {
  const data = { fotos: [{ id: "b", titulo: "Cambió" }, { id: "a", titulo: "Actual" }] };
  const path = publicationItemPath(data, ["fotos", 0], { id: "a", titulo: "Viejo" });
  assert.deepEqual(path, ["fotos", 1]);
  assert.equal(publicationValueAt(data, path).titulo, "Actual");
});

test("un registro antiguo sin ID nunca se confunde con el que ocupa su posición", () => {
  const old = { titulo: "Antigua" };
  assert.equal(publicationItemPath([{ titulo: "Otra" }, old], [0], old), null);
  assert.deepEqual(publicationItemPath([old, { titulo: "Otra" }], [0], old), [0]);
  assert.equal(publicationItemPath([{ id: "duplicado", titulo: "Otra" }, { id: "duplicado", titulo: "Cambió" }], [0], { id: "duplicado", titulo: "Anterior" }), null);
});

test("IDs antiguos duplicados en claves de mapa no impiden editar la ruta exacta observada", () => {
  const record = { id: "registro-duplicado", title: "Vive la cultura", bg: "foto" };
  const data = { "hero--61f113a3": { ...record }, "registro-duplicado": { ...record } };
  assert.deepEqual(publicationItemPath(data, ["hero--61f113a3"], record), ["hero--61f113a3"]);
  const modified = { ...data, "hero--61f113a3": { ...record, title: "Título actualizado" } };
  assert.deepEqual(publicationItemPath(modified, ["hero--61f113a3"], record), ["hero--61f113a3"]);
});

test("un array con IDs repetidos permite la entrada exacta pero rechaza una localización ambigua", () => {
  const record = { id: "repetido", titulo: "Entrada observada" };
  assert.deepEqual(publicationItemPath([{ ...record }, { id: "repetido", titulo: "Otra" }], [0], record), [0]);
  const moved = [{ id: "distinto", titulo: "Ocupa el sitio" }, { id: "repetido", titulo: "Actualizada" }, { id: "repetido", titulo: "Copia" }];
  assert.equal(publicationItemPath(moved, [0], record), null);
});

test("las traducciones no se cuentan como publicaciones duplicadas al localizar un ID", () => {
  const data = { fotos: [
    { id: "otra", titulo: "Otra ficha" },
    { id: "buscada", titulo: "Actual", translations: { en: { id: "buscada", titulo: "Current" } } },
  ] };
  assert.deepEqual(publicationItemPath(data, ["fotos", 0], { id: "buscada", titulo: "Anterior" }), ["fotos", 1]);
});

test("conflictos normales y de moderación se explican sin permitir sobrescritura", () => {
  for (const error of [{ code: "functions/aborted" }, { details: { reason: "pending-content-conflict" } }]) {
    assert.equal(isPublicationConflict(error), true);
    assert.match(publicationErrorMessage(error), /borrador se conserva/);
  }
  assert.equal(isPublicationConflict({ code: "functions/unavailable" }), false);
  assert.equal(publicationErrorMessage({ message: "Error de red" }), "Error de red");
});

test("cada carga usa una ruta propia que conserva imágenes de versiones anteriores", () => {
  const first = publicationAssetKey("contenido".repeat(20), () => "11111111-1111-1111-1111-111111111111");
  const second = publicationAssetKey("contenido".repeat(20), () => "22222222-2222-2222-2222-222222222222");
  assert.notEqual(first, second);
  assert.ok(first.length <= 80);
  assert.match(first, /^v-11111111/);
});

test("comparación incluye altas, bajas y campos cambiados sin modificar snapshots", () => {
  const before = { titulo: "Antes", active: true, quitar: "Presente" };
  const after = { titulo: "Después", active: true, nuevo: "<script>texto</script>" };
  const comparison = summarizePublicationChanges(before, after);
  assert.deepEqual(comparison.changes.map((change) => change.path), ["titulo", "quitar", "nuevo"]);
  assert.equal(comparison.changes[2].after, "<script>texto</script>");
  assert.equal(comparison.changes[1].after, "Sin contenido");
  assert.equal(before.titulo, "Antes");
});

test("comparación limita secciones grandes y avisa que el resultado está truncado", () => {
  const after = Object.fromEntries(Array.from({ length: 200 }, (_, index) => [`campo${index}`, index]));
  const comparison = summarizePublicationChanges(null, after, 80);
  assert.equal(comparison.changes.length, 80);
  assert.equal(comparison.truncated, true);
});

test("añadir en galería listado-array mantiene la ficha nueva dentro de la colección visible", () => {
  const original = { titulo: "Galería del sitio", listado: [{ id: "antigua", titulo: "Original" }] };
  const base = publicationInsertionBase(original, "nueva-unica", { preferListado: true });
  const saved = publicationSectionData(base.data, base.path, { id: base.newItemId, titulo: "Nueva" });
  assert.deepEqual(base.path, ["listado", 1]);
  assert.deepEqual(saved.listado.map((record) => record.id), ["antigua", "nueva-unica"]);
  assert.equal(saved.titulo, "Galería del sitio");
  assert.equal(Object.hasOwn(saved, "nueva-unica"), false);
  assert.equal(original.listado.length, 1);
});

test("añadir en listado con claves y mapa plano conserva el formato y los otros registros", () => {
  const old = { titulo: "Anterior", url: "https://example.com/anterior.webp" };
  for (const [original, options, expectedPath] of [
    [{ introduccion: "Texto", listado: { anterior: old } }, { preferListado: true }, ["listado", "nueva"]],
    [{ anterior: old }, {}, ["nueva"]],
  ]) {
    const base = publicationInsertionBase(original, "nueva", options);
    const saved = publicationSectionData(base.data, base.path, { id: "nueva", titulo: "Nueva" });
    assert.deepEqual(base.path, expectedPath);
    assert.deepEqual(publicationValueAt(saved, expectedPath), { id: "nueva", titulo: "Nueva" });
    assert.deepEqual(options.preferListado ? saved.listado.anterior : saved.anterior, old);
  }
});

test("añadir a un registro único raíz preserva el anterior y su identidad pública", () => {
  for (const legacy of [{ id: "id-real", bg: "foto-anterior" }, { titulo: "Anterior", url: "foto-anterior" }]) {
    const base = publicationInsertionBase(legacy, "nueva-unica", { legacyId: "id-publico-anterior" });
    const saved = publicationSectionData(base.data, base.path, { id: base.newItemId, titulo: "Nueva", bg: "foto-nueva" });
    assert.ok(Array.isArray(saved));
    assert.equal(saved.length, 2);
    assert.equal(saved[0].id, legacy.id || "id-publico-anterior");
    assert.equal(saved[1].id, "nueva-unica");
    assert.equal(saved[0].bg || saved[0].url, "foto-anterior");
    assert.equal(Object.hasOwn(legacy, "nueva-unica"), false);
    if (!legacy.id) assert.equal(Object.hasOwn(legacy, "id"), false);
  }
});

test("un único registro dentro de listado se convierte en lista sin perder metadatos", () => {
  const original = { descripcion: "Introducción", listado: { titulo: "Anterior", url: "foto" } };
  const base = publicationInsertionBase(original, "nueva", { preferListado: true, legacyId: "galeria-anterior" });
  const saved = publicationSectionData(base.data, base.path, { id: "nueva", titulo: "Nueva" });
  assert.deepEqual(base.path, ["listado", 1]);
  assert.equal(saved.descripcion, "Introducción");
  assert.equal(saved.listado[0].titulo, "Anterior");
  assert.equal(saved.listado[0].id, "galeria-anterior");
  assert.equal(saved.listado[1].titulo, "Nueva");
  assert.equal(original.listado.titulo, "Anterior");
});

test("inserción en array y colección vacía usa ID estable y no la posición", () => {
  for (const [original, expectedPath] of [[[{ id: "a" }], [1]], [null, ["id-unico"]], [{}, ["id-unico"]]]) {
    const base = publicationInsertionBase(original, "id-unico");
    assert.deepEqual(base.path, expectedPath);
    assert.equal(base.newItemId, "id-unico");
    const saved = publicationSectionData(base.data, base.path, { id: base.newItemId, titulo: "Nueva" });
    assert.equal(publicationValueAt(saved, expectedPath).id, "id-unico");
  }
  assert.throws(() => publicationInsertionBase({ existente: { titulo: "Anterior" } }, "existente"), /ya existe/);
});

test("borrar el único registro raíz produce un objeto aceptado por el endpoint de sección", () => {
  const original = { id: "unica", titulo: "Única publicación", url: "foto" };
  assert.deepEqual(publicationSectionData(original, [], null, true), {});
  assert.equal(original.id, "unica");
  assert.deepEqual(publicationSectionData({ unica: original }, ["unica"], null, true), {});
  assert.deepEqual(publicationSectionData([original], [0], null, true), []);
});

test("editar el título base actualiza su copia ES existente y conserva EN/PT y snapshots", () => {
  const before = { id: "cabanita", titulo: "Cabañita", translations: {
    es: { titulo: "Cabañita", descripcion: "Texto español" },
    en: { titulo: "Little cabin" }, pt: { titulo: "Cabana" },
  } };
  const next = { ...before, titulo: "Cabañita — título actualizado" };
  const result = syncSpanishEditorialEdits(next, before);
  assert.equal(result.translations.es.titulo, next.titulo);
  assert.equal(result.translations.es.descripcion, "Texto español");
  assert.deepEqual(result.translations.en, before.translations.en);
  assert.deepEqual(result.translations.pt, before.translations.pt);
  assert.equal(before.translations.es.titulo, "Cabañita");
  assert.equal(next.translations.es.titulo, "Cabañita");
});

test("edición explícita ES gana; no se inventan traducciones ni se sincronizan IDs, rutas o enums", () => {
  const before = { titulo: "Antes", id: "a", url: "antes.webp", tipo: "foto", translations: {
    es: { titulo: "Antes", id: "id-es", url: "es.webp", tipo: "foto" }, en: { titulo: "Before" },
  } };
  const next = { ...before, titulo: "Base nueva", id: "b", url: "despues.webp", tipo: "video", translations: {
    ...before.translations, es: { ...before.translations.es, titulo: "ES escrito por el editor" },
  } };
  const result = syncSpanishEditorialEdits(next, before);
  assert.deepEqual(result.translations.es, next.translations.es);
  assert.equal(result.translations.en.titulo, "Before");
  assert.deepEqual(syncSpanishEditorialEdits({ titulo: "Nuevo" }, { titulo: "Antes" }), { titulo: "Nuevo" });
  const missingField = syncSpanishEditorialEdits({ descripcion: "Nueva", translations: { es: { titulo: "Título" } } }, { descripcion: "Antes", translations: { es: { titulo: "Título" } } });
  assert.equal(Object.hasOwn(missingField.translations.es, "descripcion"), false);
});

test("sincronización recursiva por ID conserva identidad al reordenar arrays y mapas", () => {
  const before = { zona: { listado: [
    { id: "a", titulo: "A", descripcion: "Descripción A", translations: { es: { titulo: "A", descripcion: "Descripción A" }, en: { titulo: "English A" } } },
    { id: "b", titulo: "B", translations: { es: { titulo: "B" }, pt: { titulo: "Português B" } } },
  ] } };
  const next = { zona: { listado: [
    { ...before.zona.listado[1], titulo: "B editada" },
    { ...before.zona.listado[0], descripcion: "Descripción A editada" },
  ] } };
  const result = syncSpanishEditorialEdits(next, before);
  assert.equal(result.zona.listado[0].translations.es.titulo, "B editada");
  assert.equal(result.zona.listado[0].translations.pt.titulo, "Português B");
  assert.equal(result.zona.listado[1].translations.es.titulo, "A");
  assert.equal(result.zona.listado[1].translations.es.descripcion, "Descripción A editada");
  assert.equal(result.zona.listado[1].translations.en.titulo, "English A");
});

test("arrays heredados sin ID se localizan por sus copias ES al cambiar de posición", () => {
  const before = [
    { titulo: "Primera", translations: { es: { titulo: "Primera" }, en: { titulo: "First" } } },
    { titulo: "Segunda", translations: { es: { titulo: "Segunda" }, en: { titulo: "Second" } } },
  ];
  const result = syncSpanishEditorialEdits([
    { ...before[1], titulo: "Segunda editada" }, { ...before[0], titulo: "Primera editada" },
  ], before);
  assert.equal(result[0].translations.es.titulo, "Segunda editada");
  assert.equal(result[0].translations.en.titulo, "Second");
  assert.equal(result[1].translations.es.titulo, "Primera editada");
  assert.equal(result[1].translations.en.titulo, "First");
});
