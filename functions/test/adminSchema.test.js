const test = require("node:test");
const assert = require("node:assert/strict");
const {
  isFirebaseStorageUrl,
  sanitizeItemData,
} = require("../src/lib/adminSchema");

test("normaliza un listing y conserva traducciones permitidas", () => {
  const result = sanitizeItemData("destinos", {
    nombre: "  Isla Jambelí  ",
    descripcion: "Destino costero",
    lat: "-3.255",
    lng: -80.01,
    active: true,
    imagen:
      "https://firebasestorage.googleapis.com/v0/b/promoweapp.firebasestorage.app/o/cms%2Ffoto.webp?alt=media",
    translations: {
      en: { nombre: "Jambeli Island", descripcion: "Coastal destination" },
      de: { nombre: "No permitido" },
    },
  });

  assert.equal(result.nombre, "Isla Jambelí");
  assert.equal(result.lat, -3.255);
  assert.equal(result.translations.en.nombre, "Jambeli Island");
  assert.equal(result.translations.de, undefined);
});

test("rechaza coordenadas fuera de rango e imágenes externas", () => {
  assert.throws(
    () => sanitizeItemData("destinos", { nombre: "Lugar", lat: 100 }),
    /Latitud fuera de rango/,
  );
  assert.throws(
    () =>
      sanitizeItemData("destinos", {
        nombre: "Lugar",
        imagen: "https://images.example.com/demo.jpg",
      }),
    /Firebase Storage/,
  );
});

test("identifica URLs válidas de Firebase Storage", () => {
  assert.equal(
    isFirebaseStorageUrl("https://firebasestorage.googleapis.com/v0/b/demo/o/a"),
    true,
  );
  assert.equal(isFirebaseStorageUrl("https://example.com/a.jpg"), false);
});
