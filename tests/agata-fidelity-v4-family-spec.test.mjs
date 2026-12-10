import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const [spec, renderer, controller, contract] = await Promise.all([
  readFile(new URL("../lib/abags-fidelity-v4-family-spec.ts", import.meta.url), "utf8"),
  readFile(new URL("../app/bag-builder-final-webgl3d.tsx", import.meta.url), "utf8"),
  readFile(new URL("../app/bag-builder-final3d-controller.tsx", import.meta.url), "utf8"),
  readFile(new URL("../app/bag-builder-abags-fidelity-contract.tsx", import.meta.url), "utf8"),
]);

test("each Fidelity V4 family is locked to a real Agata product reference", () => {
  for (const reference of [
    "pastel-tote-wood-bow",
    "cream-round-taupe-flap",
    "cream-burgundy-flap",
    "small-multicolor-chain",
    "cognac-ombre-braided-satchel",
    "chocolate-crossbody-bow",
    "forest-ocean-wood-bow",
    "mustard-crescent-cream",
    "chocolate-phone-pouch",
  ]) {
    assert.ok(spec.includes(`reference: "${reference}"`), `missing geometry reference ${reference}`);
    assert.ok(contract.includes(reference), `customer fidelity contract must expose ${reference}`);
  }
});

test("family contract owns hardware anchors instead of renderer guesses", () => {
  assert.match(spec, /ringY: number/);
  const ringValues = [...spec.matchAll(/ringY:\s*([0-9.]+)/g)].map((match) => match[1]);
  assert.equal(ringValues.length, 9, "all nine families must define a ringY anchor");
  assert.ok(ringValues.every((value) => Number.isFinite(Number(value))));
  assert.match(renderer, /function familyMetrics[\s\S]*ringY:s\.ringY/);
  assert.match(renderer, /const ringY\s*=\s*metrics\.ringY/);
  assert.doesNotMatch(renderer, /config\.family === "mini" \? \.42/);
});

test("renderer and final verifier share the Agata fidelity version contract", () => {
  assert.match(spec, /ABAGS_FIDELITY_V4_RENDERER_VERSION = "abags-fidelity-v4-agata-1to1"/);
  assert.match(renderer, /ABAGS_FIDELITY_V4_RENDERER_VERSION/);
  assert.match(controller, /import \{ ABAGS_FIDELITY_V4_RENDERER_VERSION \}/);
  assert.match(controller, /const REQUIRED_RENDERER = ABAGS_FIDELITY_V4_RENDERER_VERSION;/);
  assert.doesNotMatch(controller, /const REQUIRED_RENDERER = "abags-fidelity-v4"/);
});
