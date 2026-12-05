import test from "node:test";
import assert from "node:assert/strict";
import { fetchPublicProducts } from "../app/public-products-client.ts";

test("concurrent consumers share one request, can read independently, and subsequent requests are fresh", async t => {
  let calls=0;
  let finish;
  t.mock.method(globalThis,"fetch",(_url,options)=>{
    calls++;
    assert.equal(options.cache,"no-store");
    return new Promise(resolve=>{finish=resolve;});
  });
  const a=fetchPublicProducts();
  const b=fetchPublicProducts();
  const c=fetchPublicProducts();
  assert.equal(calls,1);
  finish(Response.json({products:[{id:"sample"}]}));
  for(const response of await Promise.all([a,b,c])) assert.deepEqual(await response.json(),{products:[{id:"sample"}]});
  const fresh=fetchPublicProducts();
  assert.equal(calls,2);
  finish(Response.json({products:[]}));
  assert.deepEqual(await (await fresh).json(),{products:[]});
});

test("canceling one consumer does not cancel the shared request", async t=>{
  let finish;
  t.mock.method(globalThis,"fetch",()=>new Promise(resolve=>{finish=resolve;}));
  const controller=new AbortController();
  const a=fetchPublicProducts(controller.signal);
  const b=fetchPublicProducts();
  controller.abort();
  await assert.rejects(a,{name:"AbortError"});
  finish(Response.json({products:[1]}));
  assert.deepEqual(await (await b).json(),{products:[1]});
});

test("failed requests are released and subsequent reads can recover",async t=>{
  let calls=0;
  t.mock.method(globalThis,"fetch",()=>++calls===1?Promise.reject(new Error("network")):Promise.resolve(Response.json({products:[]})));
  await assert.rejects(fetchPublicProducts(),/network/);
  assert.deepEqual(await (await fetchPublicProducts()).json(),{products:[]});
  assert.equal(calls,2);
});

test("HTTP errors are preserved for every consumer",async t=>{
  t.mock.method(globalThis,"fetch",()=>Promise.resolve(Response.json({error:"unavailable"},{status:503})));
  const responses=await Promise.all([fetchPublicProducts(),fetchPublicProducts()]);
  for(const response of responses){assert.equal(response.status,503);assert.equal(response.ok,false);assert.equal((await response.json()).error,"unavailable");}
});
