import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");
const asModule = (source) => `data:text/javascript;base64,${Buffer.from(stripTypeScriptTypes(source)).toString("base64")}`;

test("concurrent site-content reads use one request and subsequent reads see owner changes", async (t) => {
  const { fetchPublicSiteContent } = await import(asModule(await read("app/public-site-content-client.ts")));
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (path, init) => {
    assert.equal(path, "/api/site-content");
    assert.equal(init.cache, "no-store");
    calls += 1;
    return Response.json({ content: { version: calls }, heroImageUrl: "/owner-photo.webp" });
  });
  const a = fetchPublicSiteContent();
  const b = fetchPublicSiteContent();
  assert.equal(a, b);
  assert.equal((await a).content.version, 1);
  assert.equal((await fetchPublicSiteContent()).content.version, 2);
  assert.equal(calls, 2);
});

test("atelier photo library downloads and decodes once without changing original bytes", async (t) => {
  const library = asModule(await read("lib/exact-customizer-library.ts"));
  const source = (await read("app/atelier-sprite-client.ts")).replace("../lib/exact-customizer-library", library);
  const { loadAtelierSpriteBlob } = await import(asModule(source));
  const parts = [];
  let failed = false;
  const fetchMock = t.mock.method(globalThis, "fetch", async (path) => {
    if (!failed) return new Response(null, { status: 503 });
    return new Response(await read(`public${path}`));
  });
  await assert.rejects(loadAtelierSpriteBlob(), /atelier/);
  assert.equal(fetchMock.mock.callCount(), 6);
  failed = true;
  const a = loadAtelierSpriteBlob();
  const b = loadAtelierSpriteBlob();
  assert.equal(a, b);
  const blob = await a;
  assert.equal(blob.type, "image/webp");
  for (const call of fetchMock.mock.calls.slice(6)) parts.push((await read(`public${call.arguments[0]}`)).trim());
  assert.deepEqual(Buffer.from(await blob.arrayBuffer()), Buffer.from(parts.join(""), "base64"));
  assert.equal(await loadAtelierSpriteBlob(), blob);
  assert.equal(fetchMock.mock.callCount(), 12);
});
