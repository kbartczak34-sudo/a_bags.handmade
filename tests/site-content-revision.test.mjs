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
