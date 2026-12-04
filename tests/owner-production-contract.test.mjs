import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verifyOwnerSiteContract } from "../scripts/verify-owner-site-contract.mjs";

const valid = () => ({revision:"default",heroImageUrl:"/images/hero.jpg",content:{shopping:{visible:true,atelierTitle:"Atelier",atelierDescription:"Opis",delivery:"Dostawa",care:"Pielęgnacja",faqQuestion:"Pytanie",faqAnswer:"Odpowiedź",attributes:{}}}});
test("owner-managed public contract accepts both empty and populated catalogs", () => {
  verifyOwnerSiteContract(valid());
  const current = valid();
  current.content.shopping.visible = false;
  current.content.shopping.attributes.model = {color:"Lila",shape:"",handles:"",flap:""};
  verifyOwnerSiteContract(current);
});
test("owner-managed public contract rejects stale or malformed settings", () => {
  for (const mutate of [p=>delete p.revision,p=>delete p.content.shopping,p=>p.content.shopping.attributes=[],p=>p.content.shopping.attributes.model={color:"Lila"},p=>p.content.shopping.visible="true",p=>p.heroImageUrl="//other.invalid/hero.jpg"]) {
    const current=valid();mutate(current);
    assert.throws(()=>verifyOwnerSiteContract(current));
  }
});
test("production smoke checks anonymous admin access and owner contract without writes", () => {
  const script=readFileSync("scripts/smoke-production.sh","utf8");
  assert.match(script,/node scripts\/verify-owner-site-contract\.mjs "\$body"/);
  assert.match(script,/assert_protected "\/api\/admin\/site-content"/);
});
