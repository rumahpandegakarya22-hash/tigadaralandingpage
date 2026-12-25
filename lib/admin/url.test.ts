import test from "node:test";
import assert from "node:assert/strict";
import { httpsUrl, mapsEmbed } from "./url";

test("hanya https; embed peta hanya Google Maps", () => {
  const url = httpsUrl("x");
  assert.equal(url.safeParse("https://res.cloudinary.com/a.jpg").success, true);
  for (const buruk of ["javascript:alert(1)", "data:text/html,x", "http://contoh.com", "bukan url"]) {
    assert.equal(url.safeParse(buruk).success, false, buruk);
  }
  assert.equal(mapsEmbed.safeParse("https://www.google.com/maps/embed?pb=!1m18").success, true);
  for (const buruk of ["https://contoh.com/maps/embed", "https://www.google.com.jahat.com/maps/", "https://www.google.com/search", "x"]) {
    assert.equal(mapsEmbed.safeParse(buruk).success, false, buruk);
  }
});
