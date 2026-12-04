import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const page = readFileSync("app/page.tsx", "utf8");
const parsed = ts.createSourceFile("page.tsx", page, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const source = readFileSync("lib/storefront-catalog.ts", "utf8");
const compiled = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {getCatalogColor,normalizeCatalogSearch} = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

test("comparison and owner-managed guide remain available when the mobile menu is closed", () => {
  for (const id of ["porownanie", "poradnik"]) {
    let parents;
    function find(node, ancestors = []) {
      if (ts.isJsxElement(node) && node.openingElement.attributes.properties.some(attribute =>
        ts.isJsxAttribute(attribute) && attribute.name.getText(parsed) === "id"
        && attribute.initializer && ts.isStringLiteral(attribute.initializer) && attribute.initializer.text === id)) {
        parents = ancestors;
      }
      ts.forEachChild(node, child => find(child, [...ancestors, node]));
    }
    find(parsed);
    assert.ok(parents, `${id} must be rendered`);
    const tags = parents.filter(ts.isJsxElement).map(node => node.openingElement.tagName.getText(parsed));
    assert.ok(tags.includes("main"));
    assert.ok(!tags.includes("nav") && !tags.includes("header"), `${id} must not be hidden inside navigation`);
    assert.ok(!parents.some(node => ts.isBinaryExpression(node) && node.left.getText(parsed) === "menuOpen"), `${id} must not depend on the menu state`);
  }
});

test("long production descriptions produce readable color filters", () => {
  assert.equal(getCatalogColor({name:"Emerald Elegance 💚",detail:"Ręcznie pleciona torebka w szmaragdowym kolorze, z drewnianymi uchwytami i złotym łańcuszkiem."}),"Zieleń");
  assert.equal(getCatalogColor({name:"Pink Blossom 🌸",detail:"Ręcznie pleciona torebka ombré w odcieniach różu i kremu. Drewniane uchwyty i kwiatowa kokarda."}),"Krem / Róż");
  assert.equal(getCatalogColor({name:"Violet Butterfly 💜",detail:"Ręcznie pleciona fioletowa torebka z drewnianymi uchwytami."}),"Fiolet");
});

test("owner color labels stay authoritative and unknown colors stay unspecified", () => {
  assert.equal(getCatalogColor({name:"Pink Blossom",detail:"Różowa torebka"},"  Pudrowy róż / szampański  "),"Pudrowy róż / szampański");
  assert.equal(getCatalogColor({name:"Nowy model",detail:"Ozdobny splot, złote zapięcie i regulowany pasek. Rozmiar mały."}),"");
  assert.equal(normalizeCatalogSearch("  Żółta łąka  "),"zolta laka");
});
