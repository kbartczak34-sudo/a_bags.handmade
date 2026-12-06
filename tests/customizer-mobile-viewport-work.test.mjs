import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const component = readFileSync(new URL("../app/exact-live-customizer.tsx", import.meta.url), "utf8");
const entry = readFileSync(new URL("../app/personalization-entry.tsx", import.meta.url), "utf8");

test("mobile shell only reads the viewport for an active builder, not catalog mutations", () => {
  assert.match(component, /if \(!dialog\?\.classList\.contains\("abags-vc-builder-active"\)\) return;\s*dialog\.classList\.toggle\("abags-mobile-forced", handsetViewport\.matches\)/);
  assert.match(component, /:scope > \.abags-vc-layer-root > \.abags-vc-dialog/);
  assert.match(component, /portalObserver\.observe\(document\.body, \{ childList: true \}\)/);
  assert.match(component, /dialogObserver\.observe\(dialog, \{ attributes: true, attributeFilter: \["class"\] \}\)/);
  assert.match(component, /handsetViewport\.addEventListener\("change", syncMobileViewport\)/);
  assert.match(entry, /className="abags-vc-layer-root"/);
  assert.match(entry, /, document\.body\)/);
});
