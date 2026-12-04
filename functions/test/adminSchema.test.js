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

test("preserva datos turísticos de la ERS móvil y sus traducciones sin descartar campos del editor", () => {
  const species = sanitizeItemData("floraFauna", { nombre: "Garza", nombreCientifico: "Ardea alba", translations: { en: { nombreCientifico: "Ardea alba" } } });
  assert.equal(species.nombreCientifico, "Ardea alba");
  assert.equal(species.translations.en.nombreCientifico, "Ardea alba");
  const meal = sanitizeItemData("gastronomia", { nombre: "Plato de ejemplo", ingredientes: "Arroz y pescado", translations: { pt: { ingredientes: "Arroz e peixe" } } });
  assert.equal(meal.ingredientes, "Arroz y pescado");
  assert.equal(meal.translations.pt.ingredientes, "Arroz e peixe");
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

test("hospedaje conserva precio cero y enlace de Google Maps opcionales", () => {
  const result = sanitizeItemData("hospedajes", { nombre: "Hostal de ensayo", precio: "0.00", mapsUrl: "https://maps.app.goo.gl/abc" });
  assert.equal(result.precio, 0);
  assert.equal(result.mapsUrl, "https://maps.app.goo.gl/abc");
  assert.deepEqual(sanitizeItemData("hospedajes", { nombre: "Hostal", precio: "", mapsUrl: "" }), { nombre: "Hostal" });
  for (const precio of [-1, 1.001, "no disponible", Infinity, "0x10"]) assert.throws(() => sanitizeItemData("hospedajes", { nombre: "Hostal", precio }), { code: "invalid-argument" });
  for (const mapsUrl of ["https://evil.test/", "http://maps.google.com/", "https://maps.google.com.evil.test/", "https://google.com/search", "https://user@maps.google.com/", "https://maps.google.com:8443/"]) assert.throws(() => sanitizeItemData("hospedajes", { nombre: "Hostal", mapsUrl }), { code: "invalid-argument" });
});

test("solo acepta Storage HTTP local en emulador explícito de proyecto demo y bucket correspondiente", () => {
  const previous = { FUNCTIONS_EMULATOR: process.env.FUNCTIONS_EMULATOR, GCLOUD_PROJECT: process.env.GCLOUD_PROJECT };
  const localImage = "http://127.0.0.1:9199/v0/b/demo-promoweapp.appspot.com/o/cms%2Ffoto?alt=media";
  try {
    process.env.FUNCTIONS_EMULATOR = "true";
    process.env.GCLOUD_PROJECT = "demo-promoweapp";
    assert.equal(isFirebaseStorageUrl(localImage), true);
    assert.equal(sanitizeItemData("destinos", { nombre: "Destino local", imagen: localImage }).imagen, localImage);
    assert.equal(isFirebaseStorageUrl(localImage.replace(":9199", ":9000")), false);
    assert.equal(isFirebaseStorageUrl(localImage.replace("127.0.0.1", "example.com")), false);
    assert.equal(isFirebaseStorageUrl(localImage.replace("demo-promoweapp.appspot.com", "promoweapp.appspot.com")), false);
    process.env.FUNCTIONS_EMULATOR = "false";
    assert.equal(isFirebaseStorageUrl(localImage), false);
    process.env.FUNCTIONS_EMULATOR = "true";
    process.env.GCLOUD_PROJECT = "promoweapp";
    assert.equal(isFirebaseStorageUrl(localImage), false);
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test("Storage local usa exclusivamente el puerto del emulador configurado", () => {
  const previous = Object.fromEntries(["FUNCTIONS_EMULATOR", "GCLOUD_PROJECT", "FIREBASE_STORAGE_EMULATOR_HOST"].map(key => [key, process.env[key]]));
  try {
    process.env.FUNCTIONS_EMULATOR = "true";
    process.env.GCLOUD_PROJECT = "demo-promoweapp";
    process.env.FIREBASE_STORAGE_EMULATOR_HOST = "127.0.0.1:22199";
    const image = "http://127.0.0.1:22199/v0/b/demo-promoweapp.appspot.com/o/cms%2Ffoto?alt=media";
    assert.equal(isFirebaseStorageUrl(image), true);
    assert.equal(isFirebaseStorageUrl(image.replace(":22199", ":9199")), false);
    assert.equal(isFirebaseStorageUrl(image.replace("127.0.0.1", "example.com")), false);
    process.env.FUNCTIONS_EMULATOR = "false";
    assert.equal(isFirebaseStorageUrl(image), false);
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
