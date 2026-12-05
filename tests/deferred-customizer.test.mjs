import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const layout = fs.readFileSync("app/layout.tsx","utf8");
const deferred = fs.readFileSync("app/deferred-customizer.tsx","utf8");
test("storefront does not statically import the heavy 3D runtime",()=>{
  assert.match(layout,/import ExactLiveCustomizer from "\.\/deferred-customizer"/);
  assert.match(deferred,/import\("\.\/exact-live-customizer"\)/);
  assert.match(deferred,/if \(!current \|\| started\) return;/);
  assert.match(deferred,/querySelector<HTMLElement>\("\.abags-vc-dialog"\)/);
  assert.match(deferred,/observer\.disconnect\(\)/);
  assert.match(deferred,/cancelAnimationFrame/);
});
