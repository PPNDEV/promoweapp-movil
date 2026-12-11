import test from "node:test";
import assert from "node:assert/strict";
import { nextEnabledOption, matchOption } from "../src/lib/selectNavigation.js";

const options = [
  { label: "Seleccionar", disabled: true },
  { label: "Árboles" },
  { label: "Gastronomía" },
  { label: "Hospedaje", disabled: true },
  { label: "Transporte" },
];
test("keyboard navigation skips disabled options and wraps in both directions", () => {
  assert.equal(nextEnabledOption(options, 2, 1), 4);
  assert.equal(nextEnabledOption(options, 4, 1), 1);
  assert.equal(nextEnabledOption(options, 1, -1), 4);
});
test("Home and End find first and last enabled option", () => {
  assert.equal(nextEnabledOption(options, -1, 1), 1);
  assert.equal(nextEnabledOption(options, options.length, -1), 4);
});
test("empty or disabled lists do not select an unavailable value", () => {
  assert.equal(nextEnabledOption([], -1, 1), -1);
  assert.equal(nextEnabledOption([{ disabled: true }], 0, 1), -1);
  assert.equal(matchOption(options, "hos"), -1);
});
test("typeahead ignores accents and case and cycles from the current option", () => {
  assert.equal(matchOption(options, "arB"), 1);
  assert.equal(matchOption(options, "GASTRO"), 2);
  assert.equal(matchOption([{ label: "Santa Clara" }, { label: "San Gregorio" }], "s", 0), 1);
  assert.equal(matchOption(options, "xyz"), -1);
});
