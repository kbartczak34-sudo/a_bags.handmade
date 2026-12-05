import test from "node:test";
import assert from "node:assert/strict";
import { initialView, loupeHash, parseLoupeHash, photoGeometry } from "../lib/atelier-loupe.ts";

test("a shared view restores the exact model and focal point", () => {
  const view = { id: "pudrowy róż/01", zoom: 3, x: 16, y: 87 };
  assert.deepEqual(parseLoupeHash(loupeHash(view)), view);
  assert.equal(parseLoupeHash("#detale/%zz/2/50/50"), null);
  assert.equal(parseLoupeHash("#detale/test/4/50/50"), null);
  assert.equal(parseLoupeHash("#kolekcja"), null);
  assert.deepEqual(parseLoupeHash("#detale/test/2/225/88"), { id: "test", zoom: 2, x: 100, y: 88 });
});

test("portrait and landscape images fit without cropping at 1× and can reach their edges at 3×", () => {
  const view = initialView("model");
  assert.deepEqual(photoGeometry(400, 400, 2, view), { width: 400, height: 200, left: 0, top: 100 });
  assert.deepEqual(photoGeometry(400, 400, .5, view), { width: 200, height: 400, left: 100, top: 0 });
  assert.deepEqual(photoGeometry(400, 400, 2, { ...view, zoom: 3, x: 100, y: 100 }), { width: 1200, height: 600, left: -800, top: -200 });
  assert.deepEqual(photoGeometry(400, 400, .5, { ...view, zoom: 3, x: 0, y: 0 }), { width: 600, height: 1200, left: 0, top: 0 });
});
