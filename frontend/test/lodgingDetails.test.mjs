import test from "node:test";
import assert from "node:assert/strict";
import { googleMapsUrl, validLodgingPrice, lodgingDraftError, formatLodgingPrice } from "../src/lib/lodgingDetails.js";

test("Maps sólo admite enlaces HTTPS de los hosts y rutas de Google Maps", () => {
  for (const url of ["https://maps.app.goo.gl/Abc123", "https://www.google.com/maps/place/Jambeli", "https://google.com.ec/maps?q=Jambeli", "https://maps.google.com/?q=Jambeli", "https://goo.gl/maps/Abc123"]) assert.equal(googleMapsUrl(url), url);
  for (const url of ["javascript:alert(1)", "http://maps.google.com/", "https://maps.google.com.evil.test/", "https://google.com/search?q=maps", "https://user:pass@maps.google.com/", "https://maps.google.com:8443/", "https://maps.app.goo.gl/", "https://google.com/maps\n"]) assert.equal(googleMapsUrl(url), "");
});

test("precio opcional admite cero y dos decimales sin aceptar negativos o números no finitos", () => {
  for (const amount of [undefined, null, "", 0, "0", 19.99, "25.50"]) assert.equal(validLodgingPrice(amount), true);
  for (const amount of [-1, "-1", 12.345, "15 por persona", Infinity, NaN, {}, true, "0x10"]) assert.equal(validLodgingPrice(amount), false);
  assert.match(formatLodgingPrice(0), /0/);
  assert.equal(formatLodgingPrice(undefined), "");
});

test("reordenar registros heredados no obliga a sustituir un precio anterior sin cambios", () => {
  const legacy = { id: "legacy", nombre: "Hostal", precio: "Consultar tarifa" };
  const original = { jambeli: [legacy, { id: "new", precio: 20 }] };
  assert.equal(lodgingDraftError({ jambeli: [original.jambeli[1], legacy] }, original), null);
  assert.equal(lodgingDraftError({ jambeli: [{ ...legacy, precio: "Precio inválido nuevo" }] }, original).path.join("."), "jambeli.0.precio");
  assert.match(lodgingDraftError({ jambeli: [{ id: "new", mapsUrl: "https://evil.test/map" }] }, original).message, /Google Maps/);
  assert.equal(lodgingDraftError({ jambeli: [{ id: "new", precio: 0, mapsUrl: "https://maps.app.goo.gl/abc" }] }, original), null);
});
