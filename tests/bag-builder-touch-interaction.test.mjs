import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const [renderer, layout] = await Promise.all([
  readFile(new URL("../app/bag-builder-fidelity3d.tsx", import.meta.url), "utf8"),
  readFile(new URL("../app/bag-builder-reference-v4.tsx", import.meta.url), "utf8"),
]);

test("canonical Fidelity3D canvas remains interactive after final promotion", () => {
  assert.match(renderer, /style=\{\{ touchAction: "none", userSelect: "none", WebkitUserSelect: "none" \}\}/);
  assert.match(renderer, /onPointerDown=\{\(event\) =>/);
  assert.match(renderer, /setPointerCapture/);
  assert.match(renderer, /gesture\.current\.start/);
  assert.match(renderer, /gesture\.current\.move/);
  assert.match(renderer, /onLostPointerCapture=/);
  assert.match(renderer, /addEventListener\("wheel", onWheel, \{ passive: false \}\)/);
  assert.match(renderer, /removeEventListener\("wheel", onWheel\)/);
  const layerMarker = renderer.indexOf('className="abags-pro3d-layer abags-fidelity3d-layer"');
  const layerEnd = renderer.indexOf('<div className="abags-neutral-3d"', layerMarker);
  assert.ok(layerMarker >= 0 && layerEnd > layerMarker);
  assert.ok(renderer.slice(layerMarker, layerEnd).includes("onPointerDown={(event) =>"), "gesture handlers must be attached to the hit-tested 3D layer");
  const canvasStart = renderer.indexOf("<canvas", layerEnd);
  const canvasEnd = renderer.indexOf("/>", canvasStart);
  assert.ok(canvasStart >= 0 && canvasEnd > canvasStart);
  assert.doesNotMatch(renderer.slice(canvasStart, canvasEnd), /onPointerDown=|onPointerMove=|onWheel=/, "canvas must not be the only gesture hit target");
});

test("V4 compositor does not disable input on the verified 3D canvas", () => {
  const readyBlock = layout.match(/\.abags-bag-builder-stage\[data-abags-live-stage="true"\]\[data-abags-final3d="ready"\] > \.abags-fidelity3d-layer > \.abags-fidelity3d-canvas \{[^}]+\}/)?.[0] ?? "";
  assert.match(readyBlock, /pointer-events: auto !important/);
  assert.match(readyBlock, /touch-action: none !important/);
  assert.doesNotMatch(readyBlock, /pointer-events: none !important/);
});

test("mobile builder options delegate section clicks to the option under the click coordinates", () => {
  assert.match(layout, /let button = target\?\.closest<HTMLButtonElement>\("button\[data-builder-key\]"\) \|\| null/);
  assert.match(layout, /clientX >= rect\.left/);
  assert.match(layout, /clientY >= rect\.top/);
  assert.match(layout, /button\.click\(\)/);
});

test("mobile builder options have a pointer-based touch rescue", () => {
  assert.match(layout, /const onPointerDown = \(event: PointerEvent\)/);
  assert.match(layout, /event\.pointerType !== "touch"/);
  assert.match(layout, /getBoundingClientRect\(\)/);
  assert.match(layout, /button\.click\(\)/);
  assert.match(layout, /document\.addEventListener\("pointerdown", onPointerDown, true\)/);
});

test("visible zoom controls are available to the customer", () => {
  const zoomBlock = layout.match(/\.abags-reference-layout-v4 \.abags-pro3d-zoom \{[^}]+\}/)?.[0] ?? "";
  assert.match(zoomBlock, /opacity: 1 !important/);
  assert.match(zoomBlock, /pointer-events: auto !important/);
});

test("mobile builder options have a coordinate-based touch rescue when hit testing lands on a section", () => {
  assert.match(layout, /const onTouchEnd = \(event: TouchEvent\)/);
  assert.match(layout, /getBoundingClientRect\(\)/);
  assert.match(layout, /button\.click\(\)/);
  assert.match(layout, /touchend/);
});


test("overlapping configuration cards do not steal zoom, flap, rotation or other controls", () => {
  const helper = layout.slice(layout.indexOf("function optionAtPointer"), layout.indexOf("function activeCustomerStage"));
  const compiled = ts.transpileModule(helper, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const getOption = runInNewContext(compiled + ";optionAtPointer");
  let reads = 0;
  const box = { width: 40, height: 40, left: 60, right: 100, top: 100, bottom: 140 };
  const button = { disabled: false, getBoundingClientRect: () => box };
  const hidden = { disabled: false, getBoundingClientRect: () => ({ ...box, height: 0 }) };
  const disabled = { ...button, disabled: true };
  const options = { querySelectorAll: () => { reads++; return [hidden, disabled, button]; } };
  const target = ({ shielded = false, ours = true } = {}) => ({
    closest: selector => selector.startsWith(".abags-vc-preview")
      ? (shielded ? {} : null)
      : (ours ? options : null),
  });
  assert.equal(getOption(target({ shielded: true }), 80, 120), null);
  assert.equal(getOption(target({ ours: false }), 80, 120), null);
  assert.equal(reads, 0, "don't look for cards under the preview or other panels");
  assert.equal(getOption(target(), 80, 120), button, "rescue a tap within its own option grid");
  assert.equal(getOption(target(), 20, 120), null);
  assert.match(helper, /\.abags-vc-preview, button/);
  assert.match(helper, /\.abags-builder-controls \.abags-builder-options/);
  assert.match(layout, /optionAtPointer\(target, event\.clientX, event\.clientY\)/);
  assert.match(layout, /optionAtPointer\(target, touch\.clientX, touch\.clientY\)/);
});
