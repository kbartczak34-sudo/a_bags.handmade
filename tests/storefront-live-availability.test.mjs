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
  for (const id of ["porownanie", "EditorialHelp"]) {
    let parents;
    function find(node, ancestors = []) {
      const comparison = ts.isJsxElement(node) && node.openingElement.attributes.properties.some(attribute =>
        ts.isJsxAttribute(attribute) && attribute.name.getText(parsed) === "id"
        && attribute.initializer && ts.isStringLiteral(attribute.initializer) && attribute.initializer.text === id);
      const guide = ts.isJsxSelfClosingElement(node) && node.tagName.getText(parsed) === id;
      if (comparison || guide) {
        parents = ancestors;
      }
      ts.forEachChild(node, child => find(child, [...ancestors, node]));
    }
    find(parsed);
    assert.ok(parents, `${id} must be rendered`);
    if (id === "EditorialHelp") {
      const editorial = readFileSync("app/storefront-editorial.tsx", "utf8");
      assert.match(editorial, /id="poradnik"/);
      assert.match(editorial, /content.shopping.delivery/);
      assert.match(editorial, /content.shopping.care/);
    }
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

test("preview copy upgrades the previous template and retains owner edits and visibility", () => {
  function loadModule(path, dependencies = {}) {
    const code = ts.transpileModule(readFileSync(path,"utf8"), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
    const exports = {};
    new Function("exports","require",code)(exports, name => {
      assert.ok(name in dependencies, `unexpected dependency: ${name}`);
      return dependencies[name];
    });
    return exports;
  }
  const shared = loadModule("lib/site-content-shared.ts");
  const {normalizeSiteContent} = loadModule("lib/site-content.ts", {
    "./site-content-shared": shared,
    "./runtime-env": {getRuntimeBindings:()=>({})},
  });
  const old = structuredClone(shared.defaultSiteContent);
  old.hero.title = "Ręcznie szydełkowane";
  old.hero.accent = "torebki premium.";
  old.collection.title = "Najczęściej wybierane modele";
  old.instagram.feedNote = "Najnowsze publikacje z profilu aktualizują się automatycznie.";
  const upgraded = normalizeSiteContent(old);
  assert.equal(upgraded.hero.title,"Oczko po oczku.");
  assert.equal(upgraded.hero.accent,"Po Twojemu.");
  assert.equal(upgraded.collection.title,"Która opowie Twoją historię?");
  assert.equal(upgraded.instagram.feedNote,shared.defaultSiteContent.instagram.feedNote);
  old.hero.title = "Moja autorska kolekcja";
  old.shopping.atelierTitle = "Indywidualne projekty Agaty";
  old.shopping.care = "Instrukcja właścicielki";
  old.shopping.visible = false;
  old.announcement.visible = false;
  const edited = normalizeSiteContent(old);
  assert.equal(edited.hero.title,old.hero.title);
  assert.equal(edited.shopping.atelierTitle,old.shopping.atelierTitle);
  assert.equal(edited.shopping.care,old.shopping.care);
  assert.equal(edited.shopping.visible,false);
  assert.equal(edited.announcement.visible,false);
  old.theme.ink = "#ffffff";
  assert.equal(normalizeSiteContent(old).theme.ink,shared.defaultSiteContent.theme.ink);
  old.theme.ink = "#223344";
  assert.equal(normalizeSiteContent(old).theme.ink,"#223344");
});
