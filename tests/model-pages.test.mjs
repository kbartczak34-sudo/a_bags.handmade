import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";

test("the published model page and sitemap reflect catalog edits and visibility", async () => {
  const {default: worker} = await import("../dist/server/index.js");
  const db = new DatabaseSync(":memory:");
  function statement(sql, args = []) {
    const run = () => db.prepare(sql).run(...args);
    return {
      bind: (...values) => statement(sql, values), run,
      first: () => db.prepare(sql).get(...args),
      all: () => ({results: db.prepare(sql).all(...args)}),
    };
  }
  const env = { ABAGSDB26081901: {prepare: statement, batch: items => items.map(item => item.run())},
    ASSETS: {fetch: () => new Response(null, {status:404})} };
  const get = path => worker.fetch(new Request("https://abagshandmade.pl" + path), env, {waitUntil() {}, passThroughOnException() {}});
  try {
    assert.equal((await get("/torebki/rose")).status, 200);
    db.prepare("UPDATE products SET name=?, price_cents=?, image_key=?, detail=? WHERE id=?")
      .run('Rose & Bloom', 25300, 'photo', '<rękodzieło>', 'rose');
    const page = await get("/torebki/rose");
    const html = await page.text();
    assert.match(html, /<h1>Rose &amp; Bloom<\/h1>/);
    assert.match(html, /&lt;rękodzieło&gt;/);
    assert.match(html, /product:price:amount" content="253.00"/);
    assert.match(html, /og:image" content="https:\/\/abagshandmade.pl\/api\/product-image\?id=rose/);
    assert.match(await (await get("/sitemap.xml")).text(), /<loc>https:\/\/abagshandmade.pl\/torebki\/rose<\/loc>/);
    db.prepare("UPDATE products SET is_visible=0 WHERE id='rose'").run();
    assert.equal((await get("/torebki/rose")).status, 404);
    assert.doesNotMatch(await (await get("/sitemap.xml")).text(), /torebki\/rose/);
  } finally { db.close(); }
});
