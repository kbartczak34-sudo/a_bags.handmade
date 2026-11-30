import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../scripts/smoke-customizer-anchor-integrity.mjs", import.meta.url), "utf8");
const code = source.slice(source.indexOf("function assertNearSideOrnament("), source.indexOf("async function main()"));
const assertNearSideOrnament = new Function(`${code}; return assertNearSideOrnament;`)();
const attached = () => ({
  front: { sampled: 1192, contactRatio: 252 / 1192 },
  duplicateOrnament: false,
  ornament: { current: true, baselineVerified: true, body: 80, attachment: 40 },
});

test("a visible hanging tassel is checked at its joint rather than along every free fibre", () => {
  assert.doesNotThrow(() => assertNearSideOrnament("Desktop", attached()));
});

test("a detached or stale joint fails even when the hanging bundle overlaps the body", () => {
  for (const invalid of [{ body: 0 }, { attachment: 0 }, { current: false }, { baselineVerified: false }]) {
    const evidence = attached();
    evidence.front.contactRatio = 1;
    Object.assign(evidence.ornament, invalid);
    assert.throws(() => assertNearSideOrnament("Desktop", evidence), /must reappear attached/);
  }
});

test("a hidden or duplicate ornament still fails the opposite-side check", () => {
  const hidden = attached();
  hidden.front.sampled = 0;
  assert.throws(() => assertNearSideOrnament("Mobile", hidden), /must reappear attached/);
  const duplicate = attached();
  duplicate.duplicateOrnament = true;
  assert.throws(() => assertNearSideOrnament("Mobile", duplicate), /must reappear attached/);
});
