const test = require("node:test");
const assert = require("node:assert/strict");
const {
  inspectContent,
  stableId,
} = require("../scripts/migrate-content-contract.cjs");
const {
  buildCedulaDeleteWrite,
  collectSensitiveRtdbUpdates,
} = require("../scripts/migrate-privacy-contract.cjs");

test("el dry-run detecta datos legacy sin inventar contenido", () => {
  const report = inspectContent({
    destinos: {
      legacy: {
        nombre: "Isla Jambelí",
        imagen: "https://example.com/externa.jpg",
        lat: "coordenada inválida",
      },
    },
    portada: { vision: "Este texto no es una tarjeta" },
  });

  assert.equal(report.records, 1);
  assert.equal(report.missingIds.length, 1);
  assert.equal(report.missingActive.length, 1);
  assert.equal(report.externalImages.length, 1);
  assert.equal(report.incompatibleFields.length, 1);
});

test("los IDs propuestos son estables para la misma ruta", () => {
  const first = stableId({ nombre: "Isla Jambelí" }, "content/destinos/0");
  const second = stableId({ nombre: "Isla Jambelí" }, "content/destinos/0");
  assert.equal(first, second);
});

test("ignora contenedores editoriales, valores y traducciones", () => {
  const report = inspectContent({
    actividades: {
      descripcion: "Texto de sección",
      listado: [{ nombre: "Kayak" }],
    },
    galeria: {
      foto: {
        titulo: "Manglar",
        url: "https://firebasestorage.googleapis.com/v0/b/demo/o/foto.jpg",
        translations: {
          en: { titulo: "Mangrove" },
          es: { titulo: "Manglar" },
        },
      },
    },
    portada: {
      valores: [{ nombre: "Ambientalista" }],
    },
  });

  assert.equal(report.records, 2);
  assert.deepEqual(
    report.missingIds.map(({ path }) => path),
    ["content/actividades/listado/0", "content/galeria/foto"],
  );
  assert.equal(
    Object.keys(report.proposedUpdates).some((path) => path.includes("translations")),
    false,
  );
  assert.equal(
    Object.keys(report.proposedUpdates).some((path) => path.includes("portada/valores")),
    false,
  );
});

test("incluye publicaciones individuales bajo content/listings", () => {
  const report = inspectContent({
    listings: {
      gastronomia: {
        negocio: { nombre: "Restaurante aprobado", active: true },
      },
    },
  });

  assert.equal(report.records, 1);
  assert.equal(report.missingIds[0].path, "content/listings/gastronomia/negocio");
  assert.equal(report.missingActive.length, 0);
});

test("la migración de privacidad solo elimina campos heredados permitidos", () => {
  const updates = collectSensitiveRtdbUpdates({
    content: {
      item: {
        ownerEmail: "privado@example.com",
        updatedByEmail: "privado@example.com",
        ownerUid: "uid-se-conserva",
      },
    },
    contentPending: {
      pending: { ownerEmail: "pendiente@example.com" },
    },
    usersPublic: {
      user: { ownerEmail: "fuera-de-alcance@example.com" },
    },
  });

  assert.deepEqual(updates, {
    "content/item/ownerEmail": null,
    "content/item/updatedByEmail": null,
    "contentPending/pending/ownerEmail": null,
  });
});

test("genera una escritura Firestore que elimina solo cedula", () => {
  assert.deepEqual(
    buildCedulaDeleteWrite(
      "projects/demo/databases/(default)/documents/resenas_turisticas/review",
    ),
    {
      update: {
        name: "projects/demo/databases/(default)/documents/resenas_turisticas/review",
        fields: {},
      },
      updateMask: { fieldPaths: ["cedula"] },
    },
  );
});
