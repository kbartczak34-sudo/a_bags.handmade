import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const settings = fs.readFileSync("lib/bag-builder-settings.ts", "utf8");
const fidelity = fs.readFileSync("lib/abags-builder-fidelity.ts", "utf8");
const commerce = fs.readFileSync("app/bag-builder-commerce.tsx", "utf8");
const admin = fs.readFileSync("app/panel/bag-builder-settings-manager.tsx", "utf8");
const panel = fs.readFileSync("app/panel/admin-panel.tsx", "utf8");
const exact = fs.readFileSync("app/exact-live-customizer.tsx", "utf8");
const layout = fs.readFileSync("app/layout.tsx", "utf8");
const publicRoute = fs.readFileSync("app/api/bag-builder-settings/route.ts", "utf8");
const adminRoute = fs.readFileSync("app/api/admin/bag-builder-settings/route.ts", "utf8");

test("Bag Builder pricing is fail-safe until owner enables real prices", () => {
  assert.match(settings, /pricingEnabled:\s*false/);
  assert.match(settings, /familyBaseCents:\s*\{ tote: null, round: null, bucket: null, mini: null, satchel: null, "tall-tote": null, shoulder: null, crescent: null, "phone-pouch": null \}/);
  assert.match(commerce, /Wycena indywidualna/);
  assert.doesNotMatch(settings, /familyBaseCents:\s*\{[^}]*[1-9]\d{3}/);
});

test("Bag Builder settings persist in the existing D1 database", () => {
  assert.match(settings, /getProductDb/);
  assert.match(settings, /CREATE TABLE IF NOT EXISTS bag_builder_settings/);
  assert.match(settings, /ON CONFLICT\(id\) DO UPDATE/);
  assert.match(publicRoute, /getBagBuilderSettings/);
  assert.match(adminRoute, /isAdminRequest/);
  assert.match(adminRoute, /saveBagBuilderSettings/);
});

test("settings and live commerce are bounded by real Agata construction evidence", () => {
  assert.match(settings, /AGATA_BUILDER_HANDLE_COMPATIBILITY/);
  assert.match(settings, /agataHandleAllowed/);
  assert.match(fidelity, /AGATA_BUILDER_CONSTRUCTION_COMPATIBILITY/);
  assert.match(fidelity, /tote:\s*\{[\s\S]*?handles:\s*\["none", "wood-light", "wood-dark"\][\s\S]*?flaps:\s*\["none"\][\s\S]*?straps:\s*\["none", "woven", "chain"\][\s\S]*?accents:\s*\["none", "scarf", "bow"\]/);
  assert.match(fidelity, /round:\s*\{[\s\S]*?handles:\s*\["none"\][\s\S]*?flaps:\s*\["none", "crochet"\]/);
  assert.match(fidelity, /bucket:\s*\{[\s\S]*?flaps:\s*\["none", "leather-black", "suede-burgundy", "crochet"\][\s\S]*?straps:\s*\["none", "leather", "woven-striped"\]/);
  assert.match(fidelity, /mini:\s*\{[\s\S]*?handles:\s*\["none", "wood-light"\][\s\S]*?accents:\s*\["none", "tassel", "charm"\]/);
  assert.match(commerce, /isAgataBuilderConstructionSupported/);
  assert.match(commerce, /const keys: ConstructionKey\[\] = \["handles", "strap", "flap", "accent"\]/);
  assert.match(commerce, /button\.disabled = !isCompatible/);
  assert.match(commerce, /is-incompatible/);
  assert.match(commerce, /data-builder-value="none"/);
  assert.match(commerce, /Ta opcja nie występuje w zweryfikowanych konstrukcjach tego fasonu A-Bags/);
});

test("live price composes base price with selected option modifiers", () => {
  assert.match(commerce, /familyBaseCents/);
  assert.match(commerce, /stitchCents/);
  assert.match(commerce, /flapCents/);
  assert.match(commerce, /handlesCents/);
  assert.match(commerce, /strapCents/);
  assert.match(commerce, /hardwareCents/);
  assert.match(commerce, /accentCents/);
  assert.match(commerce, /data-builder-live-price/);
  assert.match(commerce, /Cena projektu/);
});

test("customer price breakdown uses the Agata family and crochet-stitch vocabulary", () => {
  assert.match(commerce, /tote: "Kuferek \/ tote"/);
  assert.match(commerce, /round: "Okrągła"/);
  assert.match(commerce, /bucket: "Z klapą"/);
  assert.match(commerce, /mini: "Strukturalna \/ mini"/);
  assert.match(commerce, /classic: "Ażurowy V"/);
  assert.match(commerce, /herringbone: "Pionowy ażurowy"/);
  assert.match(commerce, /shell: "Promienisty"/);
  assert.match(commerce, /Ścieg szydełkowy ·/);
  assert.doesNotMatch(commerce, /Splot ·/);
});

test("owner can configure Bag Builder pricing without code changes using the same Agata terminology", () => {
  assert.match(admin, /Włącz cenę na żywo/);
  assert.match(admin, /Cena bazowa fasonu/);
  assert.match(admin, /Dopłaty do opcji/);
  assert.match(admin, /tote: "Kuferek \/ tote"/);
  assert.match(admin, /round: "Okrągła"/);
  assert.match(admin, /bucket: "Z klapą"/);
  assert.match(admin, /mini: "Strukturalna \/ mini"/);
  assert.match(admin, /"Ścieg szydełkowy"/);
  assert.match(admin, /classic: "Ażurowy V"/);
  assert.match(admin, /herringbone: "Pionowy ażurowy"/);
  assert.match(admin, /shell: "Promienisty"/);
  assert.doesNotMatch(admin, /Prostokątna|Półokrągła|Kubełkowa|Jodełka|Muszla/);
  assert.match(admin, /\/api\/admin\/bag-builder-settings/);
  assert.match(panel, /BagBuilderSettingsManager/);
});

test("commerce layer is mounted into the live customizer and styled after 3D", () => {
  assert.match(exact, /BagBuilderCommerce/);
  assert.match(layout, /bag-builder-commerce\.css/);
  assert.match(layout, /bag-builder-admin\.css/);
});

test("an older settings snapshot cannot crash a new family or bypass construction evidence", async () => {
  const { runInNewContext } = await import("node:vm");
  const { default: ts } = await import("typescript");
  const block = commerce.slice(commerce.indexOf("function adminAllows"), commerce.indexOf("function buildV2Source"));
  const compiled = ts.transpileModule(block, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const compatible = runInNewContext(compiled + ";compatible;", {
    FIDELITY_KEYS: { handles: "handles", strap: "straps", flap: "flaps" },
    isAgataBuilderConstructionSupported: (family, key, value) =>
      family === "phone-pouch" && key === "straps" && value === "crochet-braid",
  });
  const old = { compatibility: { handles: {}, straps: {}, flaps: {} } };
  assert.equal(compatible(old, "phone-pouch", "strap", "crochet-braid"), true);
  assert.equal(compatible(old, "phone-pouch", "strap", "chain"), false);
  assert.equal(compatible({ compatibility: { straps: { "phone-pouch": ["none"] } } },
    "phone-pouch", "strap", "crochet-braid"), false);
});
