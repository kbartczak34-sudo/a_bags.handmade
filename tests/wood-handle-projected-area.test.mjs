import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../scripts/smoke-customizer-anchor-integrity.mjs", import.meta.url), "utf8");
const assertions = source.slice(source.indexOf("function assertRearAccessory("), source.indexOf("async function main()"));
const assertViewEvidence = new Function(`${assertions}; return assertViewEvidence;`)();

function evidence(sampled, rotationY = 0) {
  return {
    rotationY,
    webgl: { width: 760, height: 644 },
    back: { width: 760, height: 644, sampled: 1000, contact: 600, contactRatio: .6,
      bottomContact: 100, bottomContactRatio: .5, leftContact: 50, rightContact: 50 },
    front: { width: 760, height: 644, sampled: 1000, contact: 600, contactRatio: .6,
      leftContact: 50, rightContact: 50 },
    rimTriangles: 2000,
    ground: { opacity: 1, display: "block", top: 600, pixelBottom: 600 },
    legacyChainCount: 0,
    overlayCanvases: Array.from({ length: 4 }, () => ({ width: 760, height: 644, visible: true })),
    handle: { sampled, clusterCount: 1, clusters: [{ pixels: sampled }], separationRatio: 0 },
  };
}

test("the recorded desktop 3/4 handle passes subpixel silhouette rounding", () => {
  // Actual failing production/CI frame: front 2635; 3/4 1927; yaw -0.62.
  const front = evidence(2635);
  assert.doesNotThrow(() => assertViewEvidence("Desktop", "Przód", front));
  assert.doesNotThrow(() => assertViewEvidence("Desktop", "3/4", evidence(1927, -.62), front));
});

test("a materially reduced or missing oblique handle still blocks release", () => {
  for (const sampled of [1800, 1000, 0]) {
    assert.throws(() => assertViewEvidence("Desktop", "3/4", evidence(sampled, -.62), evidence(2635)), /lost projected area/);
  }
});

test("the front handle floor and two substantial side arches remain required", () => {
  assert.throws(() => assertViewEvidence("Desktop", "Przód", evidence(999)), /missing or too small/);
  assert.throws(() => assertViewEvidence("Desktop", "Bok", evidence(1927, Math.PI / 2), evidence(2635)), /depth separation/);
  const detached = evidence(1927, -.62);
  detached.handle.clusterCount = 3;
  assert.throws(() => assertViewEvidence("Desktop", "3/4", detached, evidence(2635)), /implausible number/);
});
