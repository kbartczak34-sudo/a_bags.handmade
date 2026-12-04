import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
const source=readFileSync("scripts/smoke-customizer-anchor-integrity.mjs","utf8");
const check=new Function(source.slice(source.indexOf("function assertRearAccessory("),source.indexOf("function assertViewEvidence("))+";return assertRearAccessory;")();
const evidence=()=>({strapOwner:"webgl-band",strapTriangles:1000,duplicateStrap:false,back:{sampled:585,contact:493,contactRatio:493/585,bottom:46,bottomContact:46,bottomContactRatio:1,leftContact:231,rightContact:262}});
test("foreshortened mobile band with complete measured contact passes",()=>assert.doesNotThrow(()=>check("mobile-woven","3/4",evidence())));
test("small band contact still requires sufficient samples, both attachment sides, and no duplicates",()=>{
 for(const patch of [{bottom:12,bottomContact:12},{bottomContact:39,bottomContactRatio:39/46},{leftContact:0},{contact:0,contactRatio:0},{bottom:60,bottomContact:49,bottomContactRatio:49/60}]){
 const item=evidence();Object.assign(item.back,patch);assert.throws(()=>check("mobile","3/4",item));
 }
 const duplicate=evidence();duplicate.duplicateStrap=true;assert.throws(()=>check("mobile","3/4",duplicate));
});
test("filtered product cards keep stable IDs and safe text rendering",()=>{
 const page=readFileSync("app/page.tsx","utf8"),experience=readFileSync("app/storefront-experience.tsx","utf8"),preview=readFileSync("app/product-preview-enhancer.tsx","utf8");
 assert.match(page,/data-abags-product-id=\{product.id\}/);
 assert.match(page,/abags:reveal-product/);assert.match(experience,/abags:reveal-product/);
 assert.match(experience,/byId.get\(card.dataset.abagsProductId/);
 assert.doesNotMatch(experience,/meta\.innerHTML/);
 assert.match(preview,/target.closest\("\[data-abags-wishlist-id\]"\)/);
});
test("owner settings cannot publish defaults after failed initial read",()=>{
 for(const p of ["app/panel/site-content-editor.tsx","app/panel/contact-social-manager.tsx"]){
 const code=readFileSync(p,"utf8");assert.match(code,/if \(!loaded \|\| saving\) return/);assert.match(code,/setLoaded\(true\)/);assert.match(code,/Ponów odczyt/);
 }
});


test("edge-on mobile WebGL band retains verified contact despite slight raster foreshortening",()=>{
 const side=()=>({...evidence(),back:{sampled:147,contact:147,bottom:60,bottomContact:60,leftContact:111,rightContact:36,contactRatio:1,bottomContactRatio:1}});
 assert.doesNotThrow(()=>check("mobile-woven","Bok",side()));
 for(const patch of [{sampled:139,contact:139},{contact:135,contactRatio:135/147},{bottomContact:55,bottomContactRatio:55/60},{rightContact:0}]){
   const item=side();Object.assign(item.back,patch);assert.throws(()=>check("mobile-woven","Bok",item));
 }
 assert.throws(()=>check("desktop-woven","Bok",side()));
 assert.throws(()=>check("mobile-woven","3/4",side()));
 assert.throws(()=>check("mobile-chain","Bok",{...side(),strapOwner:"canvas"}));
});
