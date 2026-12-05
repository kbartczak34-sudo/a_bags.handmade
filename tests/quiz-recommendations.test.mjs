import test from "node:test";
import assert from "node:assert/strict";
import {rankQuizProducts} from "../lib/quiz-recommendations.ts";
const models = ["Kremowa z paskiem", "Szmaragdowa z łańcuszkiem i kokardą", "Turkusowa na pasku"].map((detail,i)=>({id:String(i),detail,name:"Model",stitchType:""}));
test("quiz keeps all distinct models, ranked by the preferences their descriptions support",()=>{
  const results=rankQuizProducts([...models,models[1]],["Zieleń i turkus","Na łańcuszku","Apaszka lub kokarda"]);
  assert.deepEqual(results.map(r=>[r.product.id,r.matches.length,r.exact]),[["1",3,true],["2",1,false],["0",0,false]]);
  assert.ok(rankQuizProducts(models,["","",""]).every(r=>!r.exact && r.matches.length===0));
});
