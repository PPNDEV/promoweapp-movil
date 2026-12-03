const test = require("node:test");
const assert = require("node:assert/strict");
const { isValidCedula } = require("../src/handlers/reviews");

test("valida una cédula ecuatoriana y rechaza formatos inválidos", () => {
  assert.equal(isValidCedula("1710034065"), true);
  assert.equal(isValidCedula("0000000000"), false);
  assert.equal(isValidCedula("texto"), false);
});
