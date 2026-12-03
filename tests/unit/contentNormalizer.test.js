import test from "node:test";
import assert from "node:assert/strict";
import {
  dedupeHeroSlides,
  normalizeContentNode,
  normalizeHeroSlides,
  normalizeSiteSettings,
} from "../../src/utils/contentNormalizer.js";

test("actualiza la marca heredada en la portada y conserva la URL original", () => {
  const legacy = ["Visit", "Santa", "Rosa"].join(" ");
  const image = "https://example.test/visit-santa-rosa.png";
  const [slide] = normalizeHeroSlides({
    first: { bg: image, tag: legacy, translations: { en: { title: `Discover ${legacy.toUpperCase()}` } } },
  }, "en");
  assert.equal(slide.tag, "Promoweapp");
  assert.equal(slide.title, "Discover Promoweapp");
  assert.equal(slide.bg, image);
  assert.equal(normalizeSiteSettings({ place: { name: legacy } }).place.name, "Promoweapp");
  assert.equal(normalizeSiteSettings({ place: { name: "Santa Rosa" } }).place.name, "Santa Rosa");
});

test("adapta únicamente las listas conocidas y conserva la isla", () => {
  const result = normalizeContentNode(
    {
      descripcion: "Texto introductorio",
      jambeli: [{ id: "hostal-1", nombre: "Hostal Sol", lat: -3.2, lng: -80.1 }],
      tarifas: [{ tipo: "Doble", tarifa: "$20" }],
    },
    "hospedajes",
  );
  assert.equal(result.length, 1);
  assert.equal(result[0].id, "hostal-1");
  assert.equal(result[0].island, "Jambelí");
});

test("combina contenido editorial y publicaciones individuales", () => {
  const result = normalizeContentNode(
    { listado: [{ id: "editorial-1", nombre: "Manglar" }] },
    "actividades",
    { negocio1: { id: "negocio-1", nombre: "Tour comunitario" } },
  );
  assert.deepEqual(result.map((item) => item.origin), ["editorial", "listing"]);
});

test("adapta patrimonio de eventos sin convertir textos editoriales", () => {
  const result = normalizeContentNode(
    {
      patrimonio: {
        material: {
          uno: { id: "pat-1", nombre: "Museo activo", active: true },
          descripcion: "Texto editorial",
        },
      },
    },
    "eventos",
  );
  assert.deepEqual(result.map((item) => item.id), ["pat-1"]);
  assert.equal(result[0].category, "material");
});

test("oculta active o activo false y conserva registros legacy", () => {
  const result = normalizeContentNode(
    {
      listado: [
        { id: "legacy", nombre: "Visible" },
        { id: "off-1", nombre: "Oculto", active: false },
        { id: "off-2", nombre: "Oculto 2", activo: false },
      ],
    },
    "destinos",
  );
  assert.deepEqual(result.map((item) => item.id), ["legacy"]);
});

test("usa la traducción solicitada y vuelve al español del registro", () => {
  const source = {
    listado: [
      {
        id: "destino-1",
        nombre: "Nombre base",
        descripcion: "Base",
        translations: {
          es: { nombre: "Destino español", descripcion: "Descripción española" },
          en: { nombre: "English destination" },
        },
      },
    ],
  };
  const [english] = normalizeContentNode(source, "destinos", null, "en");
  const [portuguese] = normalizeContentNode(source, "destinos", null, "pt");
  assert.equal(english.title, "English destination");
  assert.equal(english.description, "Descripción española");
  assert.equal(portuguese.title, "Destino español");
});

test("la portada conserva solo registros activos con imagen", () => {
  const slides = normalizeHeroSlides({
    textOnly: { id: "text", title: "No es una portada" },
    hidden: { id: "hidden", bg: "https://example.test/hidden.jpg", active: false },
    photo: { id: "photo", bg: "https://example.test/photo.jpg", order: 2 },
  });
  assert.deepEqual(slides.map((slide) => slide.id), ["photo"]);
});

test("la portada muestra una sola diapositiva por id al combinar sus fuentes", () => {
  const image = "https://example.test/photo.jpg";
  const id = "registro-2c11e405ea";
  const current = normalizeHeroSlides({
    [id]: { id, bg: image, title: "Portada actual", order: 1 },
    copy: { id, bg: image, title: "Copia", order: 2 },
  });
  const legacy = normalizeHeroSlides({
    old: { id, bg: image, title: "Portada antigua" },
    other: { id: "otra-portada", bg: image, title: "Otra portada" },
  });

  const slides = dedupeHeroSlides([...current, ...legacy]);

  assert.deepEqual(slides.map(({ id, title }) => [id, title]), [
    [id, "Portada actual"],
    ["otra-portada", "Otra portada"],
  ]);
});
