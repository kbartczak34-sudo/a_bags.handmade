import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const lib = readFileSync("lib/site-content.ts", "utf8");
const api = readFileSync("app/api/admin/site-content/route.ts", "utf8");
test("settings writes compare the current revision and exact stored row atomically", () => {
  assert.match(lib, /current.updatedAt !== expectedRevision/);
  assert.match(lib, /UPDATE app_settings SET value = \? WHERE key = \? AND value = \? RETURNING key/);
  assert.match(lib, /ON CONFLICT\(key\) DO NOTHING RETURNING key/);
  assert.match(lib, /if \(!written\) throw new SiteContentConflictError/);
  assert.match(api, /error instanceof SiteContentConflictError.*409/);
});
test("both owner editors include the loaded revision and adopt the published revision", () => {
  for (const name of ["site-content-editor", "contact-social-manager"]) {
    const editor = readFileSync("app/panel/" + name + ".tsx", "utf8");
    assert.match(editor, /formData.set\("revision", revision\)/);
    assert.match(editor, /setRevision\(/);
  }
});

import ts from "typescript";
import { DatabaseSync } from "node:sqlite";

function loadModule(source, dependencies) {
  const result = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const exports = {};
  new Function("exports", "require", result.outputText)(exports, (id) => {
    if (!(id in dependencies)) throw new Error("Unexpected import: " + id);
    return dependencies[id];
  });
  return exports;
}

function fixture() {
  const db = new DatabaseSync(":memory:");
  const binding = {
    prepare(sql) {
      const statement = db.prepare(sql);
      let args = [];
      return {
        bind(...values) { args = values; return this; },
        async first() { return statement.get(...args) ?? null; },
        async run() { return statement.run(...args); }
      };
    }
  };
  const shared = loadModule(readFileSync("lib/site-content-shared.ts", "utf8"), {});
  const store = loadModule(lib, {
    "./site-content-shared": shared,
    "./runtime-env": { getRuntimeBindings: () => ({ DB: binding }) }
  });
  return { db, store };
}

test("actual SQLite compare-and-swap allows exactly one of two simultaneous first saves", async () => {
  const { db, store } = fixture();
  try {
    const initial = await store.getSiteContentPayload();
    const results = await Promise.allSettled([
      store.saveSiteContent(initial.content, undefined, initial.revision),
      store.saveSiteContent(initial.content, undefined, initial.revision)
    ]);
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(results.filter(r => r.status === "rejected" && r.reason.name === "SiteContentConflictError").length, 1);
    const latest = await store.getSiteContentPayload();
    assert.notEqual(latest.revision, initial.revision);
  } finally { db.close(); }
});

test("stale editor cannot overwrite a newer owner's content or image", async () => {
  const { db, store } = fixture();
  try {
    const initial = await store.getSiteContentPayload();
    const saved = await store.saveSiteContent(initial.content, { key: "test/hero.jpg", contentType: "image/jpeg" }, initial.revision);
    const newer = { ...saved.payload.content, shopping: { ...saved.payload.content.shopping, faqAnswer: "Aktualna odpowiedź właścicielki." } };
    const published = await store.saveSiteContent(newer, undefined, saved.payload.revision);
    await assert.rejects(store.saveSiteContent(initial.content, null, saved.payload.revision), { name: "SiteContentConflictError" });
    assert.equal((await store.getSiteContentPayload()).content.shopping.faqAnswer, newer.shopping.faqAnswer);
    assert.equal((await store.getSiteImageRecord()).key, "test/hero.jpg");
    assert.notEqual(published.payload.revision, saved.payload.revision);
  } finally { db.close(); }
});

test("corrupted stored data is not silently replaced by defaults", async () => {
  const { db, store } = fixture();
  try {
    const initial = await store.getSiteContentPayload();
    await store.saveSiteContent(initial.content, undefined, initial.revision);
    db.prepare("UPDATE app_settings SET value = ? WHERE key = ?").run("{broken", "site_content_v1");
    await assert.rejects(store.getSiteContentPayload());
    await assert.rejects(store.saveSiteContent(initial.content, undefined, "default"));
    assert.equal(db.prepare("SELECT value FROM app_settings WHERE key = ?").get("site_content_v1").value, "{broken");
  } finally { db.close(); }
});

test("owner catalog fields remain optional without disabling required fields in the site editor", () => {
  const editor = readFileSync("app/panel/site-content-editor.tsx", "utf8");
  assert.match(editor, /required = true/);
  assert.equal((editor.match(/required=\{required\}/g) ?? []).length, 2);
  assert.match(editor, /<EditorField key=\{field\} label=\{label\} required=\{false\} value=\{content.shopping.attributes/);
});

test("a content edit persists when catalog attributes are empty or partial", async () => {
  const { db, store } = fixture();
  try {
    const { content, revision } = await store.getSiteContentPayload();
    content.hero.title = "Nagłówek edytowany przez właścicielkę";
    content.shopping.attributes = {
      sample: { color: "Oliwka", shape: "", handles: "", flap: "" },
      other: { color: "", shape: "", handles: "", flap: "" },
    };
    await store.saveSiteContent(content, undefined, revision);
    const saved = await store.getSiteContentPayload();
    assert.equal(saved.content.hero.title, content.hero.title);
    assert.deepEqual(saved.content.shopping.attributes, { sample: content.shopping.attributes.sample });
  } finally { db.close(); }
});

test("owner-published product facts persist with no inferred availability", async () => {
  const { db, store } = fixture();
  try {
    const { content, revision } = await store.getSiteContentPayload();
    content.shopping.attributes = {
      rose: { color: "Zieleń", shape: "", handles: "", flap: "", dimensions: " 24 × 16 cm ", availability: "made_to_order", leadTime: " 3–5 dni roboczych " },
      lila: { color: "", shape: "", handles: "", flap: "", availability: "not-an-owner-status", leadTime: "Jutro" },
      other: { color: "", shape: "", handles: "", flap: "", availability: "unavailable", leadTime: "Jutro" },
    };
    await store.saveSiteContent(content, undefined, revision);
    const saved = (await store.getSiteContentPayload()).content.shopping.attributes;
    assert.deepEqual(saved.rose, { ...content.shopping.attributes.rose, dimensions: "24 × 16 cm", leadTime: "3–5 dni roboczych" });
    assert.equal(saved.lila, undefined);
    assert.equal(saved.other.availability, "unavailable");
    assert.equal(saved.other.leadTime, undefined);
  } finally { db.close(); }
});

test("public product sheet shows the maker's confirmed facts and a model-specific enquiry", async () => {
  const { db, store } = fixture();
  try {
    const shared = loadModule(readFileSync("lib/site-content-shared.ts", "utf8"), {});
    const product = { id: "rose", name: "Przykładowa & wyjątkowa", detail: "", price: 250, unitAmount: 25000, imageUrl: "/api/product-image?id=rose", materials: "Sznurek", careInstructions: "Czyść delikatnie" };
    const route = loadModule(readFileSync("app/torebki/[id]/route.ts", "utf8"), {
      "../../../lib/products": { findVisibleProductsByIds: async ids => new Map(ids.includes("rose") ? [["rose", product]] : []) },
      "../../../lib/product-url": { productPath: id => "/torebki/" + id, storefrontOrigin: "https://abagshandmade.pl" },
      "../../../lib/site-content": store,
      "../../../lib/storefront-sales-mode": loadModule(readFileSync("lib/storefront-sales-mode.ts", "utf8"), {}),
      "../../../lib/site-content-shared": shared,
    });
    const read = async (id) => route.GET(new Request("https://abagshandmade.pl/torebki/" + id), { params: Promise.resolve({ id }) });
    const first = await read("rose");
    assert.equal(first.status, 200);
    const firstHtml = await first.text();
    assert.match(firstHtml, /Do potwierdzenia w pracowni/);
    assert.doesNotMatch(firstHtml, /Gotowa do wysyłki|Termin wysyłki:|Czas wykonania:/);
    assert.match(firstHtml, /mailto:a_bags\.handmade@outlook\.com\?subject=.*https%3A%2F%2Fabagshandmade\.pl%2Ftorebki%2Frose/);
    assert.match(firstHtml, /href="\/#detale\/rose\/2\/50\/50"/);
    const { content, revision } = await store.getSiteContentPayload();
    content.shopping.attributes.rose = { ...shared.emptyCatalogAttributes, dimensions: "<24 cm", availability: "ready", leadTime: "2 dni" };
    await store.saveSiteContent(content, undefined, revision);
    const second = await read("rose");
    const html = await second.text();
    assert.match(html, /Gotowa do wysyłki/);
    assert.match(html, /Termin wysyłki: 2 dni/);
    assert.match(html, /<dt>Wymiary<\/dt><dd>&lt;24 cm<\/dd>/);
    assert.match(html, /Pielęgnacja/);
    assert.equal((await read("no-product")).status, 404);
  } finally { db.close(); }
});
