import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

async function load(path) {
  const { outputText } = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

const { restoreCart, updateCartQuantity, buildCartInquiry } = await load("lib/storefront-cart.ts");
const { missingProductCompliance, productComplianceComplete } = await load("lib/product-compliance.ts");

test("saved carts recover valid quantities without accepting broken entries", () => {
  assert.deepEqual(restoreCart({ lila: 17, rose: 2, natural: "3", pastel: -1, black: 1.5 }), { lila: 10, rose: 2 });
  assert.deepEqual(restoreCart(["lila", "rose"]), {});
  assert.deepEqual(restoreCart(null), {});
});

test("cart limits keep quantities valid for checkout and allow removing a saved model", () => {
  const full = { lila: 10 };
  assert.equal(updateCartQuantity(full, "lila", 1), full);
  assert.deepEqual(updateCartQuantity({ lila: 1 }, "lila", -1), {});
  const models = Object.fromEntries(Array.from({ length: 12 }, (_, index) => [`model-${index}`, 1]));
  assert.equal(updateCartQuantity(models, "model-new", 1), models);
  assert.equal(updateCartQuantity(models, "model-0", 1)["model-0"], 2);
});

test("cart inquiry uses the actual selected models and requests confirmation", () => {
  const message = buildCartInquiry([{ name: "Blush Rose 🌸", quantity: 2 }, { name: "Violet Butterfly 💜", quantity: 1 }]);
  assert.match(message, /Blush Rose 🌸 \(szt\. 2\)/);
  assert.match(message, /Violet Butterfly 💜 \(szt\. 1\)/);
  assert.match(message, /dostępności, aktualnej cenie i przewidywanym terminie/);
});

test("the owner list and purchase gate agree on missing product fields", () => {
  const product = { productIdentifier: "AB-01", materials: "sznurek", careInstructions: "  ", safetyInfo: "" };
  assert.deepEqual(missingProductCompliance(product), ["pielęgnacja", "informacje o bezpieczeństwie"]);
  assert.equal(productComplianceComplete(product), false);
  assert.equal(productComplianceComplete({ ...product, careInstructions: "Wpis", safetyInfo: "Informacja" }), true);
});
