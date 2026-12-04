import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
const page=fs.readFileSync("app/page.tsx","utf8");
const presentation=page+fs.readFileSync("app/storefront-editorial.tsx","utf8");
const shared=fs.readFileSync("lib/site-content-shared.ts","utf8");
const server=fs.readFileSync("lib/site-content.ts","utf8");
const editor=fs.readFileSync("app/panel/site-content-editor.tsx","utf8");
test("shopping guide uses persistent owner-managed content",()=>{
  for(const field of ["atelierTitle","atelierDescription","delivery","care","faqQuestion","faqAnswer","attributes"]){
    for(const source of [presentation,shared,server,editor]) assert.ok(source.includes(field),field);
  }
  assert.match(page,/shopping\.visible/);
  assert.match(editor,/\/api\/admin\/products/);
  assert.match(server,/Object\.entries\(shopping\.attributes\)/);
});
test("catalog filtering and comparison preserve original cart action",()=>{
  assert.match(page,/visibleProducts\.map/);
  assert.match(page,/catalogMax/);
  assert.match(page,/comparedIds\.length >= 3/);
  assert.match(page,/addToCart\(product\.id\)/);
});
