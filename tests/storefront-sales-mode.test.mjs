import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (file) => readFileSync(file, "utf8");

test("compiled production Worker keeps both online order creation paths closed", async () => {
  const { default: worker } = await import("../dist/server/index.js");
  const env = {
    ASSETS: { fetch: () => new Response(null, { status: 404 }) },
    ABAGSDB26081901: { prepare() { throw new Error("Paused checkout should not query products or snapshots"); } },
  };
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  for (const path of ["/api/checkout", "/api/configurator/checkout"]) {
    const response = await worker.fetch(new Request("https://abagshandmade.pl" + path, { method: "POST", body: "{}" }), env, ctx);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal((await response.json()).code, "online_sales_paused");
  }
  const status = await worker.fetch(new Request("https://abagshandmade.pl/api/legal-status"), env, ctx);
  const data = await status.json();
  assert.equal(data.onlineSalesPaused, true);
  assert.equal(data.onlineCheckoutAvailable, false);
});

test("showroom retains catalogue list, enquiry, and configurator, not payment handoff", () => {
  const home = read("app/page.tsx");
  assert.match(home, /storefrontSalesPaused \? "Moja lista"/);
  assert.match(home, /storefrontSalesPaused \? "Dodaj do listy"/);
  assert.match(home, /!storefrontSalesPaused && checkoutOpen/);
  assert.match(home, /href=\{cartEmailHref\}/);
  assert.match(home, /href=\{cartWhatsAppHref\}/);
  assert.match(read("app/exact-live-customizer.tsx"), /!storefrontSalesPaused && <BagBuilderCheckoutHandoff/);
  assert.match(read("app/layout.tsx"), /<ExactLiveCustomizer\s*\/>/);
  assert.match(read("app/layout.tsx"), /images: \[socialPhoto\]/);
});
