import test from "node:test";
import assert from "node:assert/strict";
import { editorialTranslations, lookupSpanishTranslation, translateEditorialTree } from "../src/locales/editorial-translations.js";

test("todas las traducciones editoriales recuperadas tienen inglés y portugués", () => {
  for (const [spanish, translation] of Object.entries(editorialTranslations)) {
    for (const language of ["en", "pt"]) {
      assert.ok(translation[language].trim(), `${language}: ${spanish}`);
      assert.equal(lookupSpanishTranslation(spanish, language), translation[language]);
    }
  }
});

test("traducciones reales del CMS conservan prioridad sobre el diccionario", () => {
  const source = { titulo: "Patrimonio intangible", translations: { en: { titulo: "Custom English CMS title" } } };
  assert.equal(translateEditorialTree(source, "en").titulo, "Custom English CMS title");
});

test("copias españolas en un idioma extranjero se traducen sin tocar fuente ni datos técnicos", () => {
  const source = { titulo: "Patrimonio intangible", id: "Patrimonio intangible", imagen: "https://example.com/original.jpg", raw: { titulo: "Patrimonio intangible" }, translations: { en: { titulo: "Patrimonio intangible" } } };
  const result = translateEditorialTree(source, "en");
  assert.equal(result.titulo, "Intangible heritage");
  assert.equal(result.id, source.id);
  assert.equal(result.imagen, source.imagen);
  assert.equal(result.raw.titulo, source.raw.titulo);
  assert.equal(source.titulo, "Patrimonio intangible");
  assert.deepEqual(result.translations, source.translations);
});

test("introducciones anidadas se localizan, texto nuevo desconocido permanece", () => {
  const result = translateEditorialTree({ bloque: { titulo: "Patrimonio tangible" }, descripcion: "Texto nuevo no publicado previamente." }, "pt");
  assert.equal(result.bloque.titulo, "Patrimônio material");
  assert.equal(result.descripcion, "Texto nuevo no publicado previamente.");
});
