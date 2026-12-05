import { spawn, spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const productionUrl = process.env.ABAGS_PRODUCTION_URL || "https://abagshandmade.pl";
const port = 9791;
const qaDir = "artifacts/storefront-performance";
const timeoutMs = 60_000;
const cdpTimeoutMs = 8_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function chromeBinary() {
  for (const candidate of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]) {
    const found = spawnSync("which", [candidate], { encoding: "utf8" });
    if (found.status === 0 && found.stdout.trim()) return found.stdout.trim();
  }
  throw new Error("Chrome/Chromium is not available on the CI runner.");
}

async function waitJson(url, options = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, options);
      if (response.ok) return response.json();
      lastError = new Error(`${response.status} ${response.statusText}`);
    } catch (error) {
      lastError = error;
    }
    await sleep(200);
  }
  throw lastError instanceof Error ? lastError : new Error(`Timed out waiting for ${url}`);
}

async function connectCdp(webSocketDebuggerUrl) {
  const socket = new WebSocket(webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("CDP connection timed out.")), cdpTimeoutMs);
    socket.addEventListener("open", () => { clearTimeout(timer); resolve(); }, { once: true });
    socket.addEventListener("error", () => { clearTimeout(timer); reject(new Error("CDP connection failed.")); }, { once: true });
  });

  let id = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(String(event.data));
    if (!message.id) return;
    const waiter = pending.get(message.id);
    if (!waiter) return;
    pending.delete(message.id);
    clearTimeout(waiter.timer);
    if (message.error) waiter.reject(new Error(message.error.message || "CDP error"));
    else waiter.resolve(message.result);
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const messageId = ++id;
    const timer = setTimeout(() => {
      pending.delete(messageId);
      reject(new Error(`CDP command timed out: ${method}`));
    }, cdpTimeoutMs);
    pending.set(messageId, { resolve, reject, timer });
    socket.send(JSON.stringify({ id: messageId, method, params }));
  });

  return { socket, send };
}

function valueOf(result) {
  if (result?.exceptionDetails) throw new Error(result.exceptionDetails.text || "Runtime evaluation failed.");
  return result?.result?.value;
}

async function main() {
  const binary = chromeBinary();
  await mkdir(qaDir,{recursive:true});
  const chrome=spawn(binary,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--disable-default-apps","--no-first-run",`--remote-debugging-port=${port}`,"about:blank"],{stdio:"ignore"});
  const results=[];
  try {
    await waitJson(`http://127.0.0.1:${port}/json/version`);
    for (const profile of [
      {name:"desktop",width:1440,height:900,dpr:1,mobile:false,cpu:1,latency:0,download:-1,upload:-1},
      {name:"mobile-4g",width:390,height:844,dpr:2,mobile:true,cpu:4,latency:150,download:200000,upload:93750},
    ]) {
      const target=await waitJson(`http://127.0.0.1:${port}/json/new?about:blank`,{method:"PUT"});
      const {socket,send}=await connectCdp(target.webSocketDebuggerUrl);
      try {
        await send("Page.enable");
        await send("Network.enable");
        await send("Network.setCacheDisabled",{cacheDisabled:true});
        await send("Emulation.setDeviceMetricsOverride",{width:profile.width,height:profile.height,deviceScaleFactor:profile.dpr,mobile:profile.mobile});
        await send("Emulation.setTouchEmulationEnabled",{enabled:profile.mobile});
        await send("Emulation.setCPUThrottlingRate",{rate:profile.cpu});
        await send("Network.emulateNetworkConditions",{offline:false,latency:profile.latency,downloadThroughput:profile.download,uploadThroughput:profile.upload});
        await send("Page.addScriptToEvaluateOnNewDocument",{source:`window.__abagsPerf={lcp:null,cls:0,longTasks:[],lcpElement:null};for(const type of ["largest-contentful-paint","layout-shift","longtask"]){try{new PerformanceObserver(list=>{for(const e of list.getEntries()){if(type==="largest-contentful-paint"){window.__abagsPerf.lcp=e.startTime;window.__abagsPerf.lcpElement=e.element?.tagName||null;}if(type==="layout-shift"&&!e.hadRecentInput)window.__abagsPerf.cls+=e.value;if(type==="longtask")window.__abagsPerf.longTasks.push(e.duration);}}).observe({type,buffered:true});}catch{}}performance.setResourceTimingBufferSize(3000);`});
        await send("Page.navigate",{url:productionUrl});
        const start=Date.now();
        let ready=false;
        while(Date.now()-start<55000){
          try {ready=Boolean(valueOf(await send("Runtime.evaluate",{expression:"document.readyState === 'complete' && Boolean(document.querySelector('.hero-product-photo'))",returnByValue:true})));}catch{}
          if(ready)break;
          await sleep(500);
        }
        await sleep(4000);
        const metrics=valueOf(await send("Runtime.evaluate",{returnByValue:true,expression:`JSON.stringify((()=>{const nav=performance.getEntriesByType("navigation")[0];const resources=performance.getEntriesByType("resource");const scripts=resources.filter(e=>e.initiatorType==="script"||/\\.m?js(?:\\?|$)/.test(e.name));const products=resources.filter(e=>new URL(e.name).pathname==="/api/products");const sum=(items,key)=>items.reduce((s,e)=>s+(e[key]||0),0);const round=n=>Math.round(n);return{ready:document.readyState,ttfbMs:round(nav?.responseStart||0),domContentLoadedMs:round(nav?.domContentLoadedEventEnd||0),loadMs:round(nav?.loadEventEnd||0),fcpMs:round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime||0),lcpMs:window.__abagsPerf.lcp===null?null:round(window.__abagsPerf.lcp),lcpElement:window.__abagsPerf.lcpElement,clsSum:Number(window.__abagsPerf.cls.toFixed(4)),longTasks:window.__abagsPerf.longTasks.length,longTaskBlockingMs:round(window.__abagsPerf.longTasks.reduce((s,n)=>s+Math.max(0,n-50),0)),resourceCount:resources.length,transferBytes:sum(resources,"transferSize"),scriptCount:scripts.length,scriptTransferBytes:sum(scripts,"transferSize"),productRequestCount:products.length,productRequestMs:products.map(e=>round(e.duration)),largestResources:[...resources].sort((a,b)=>b.transferSize-a.transferSize).slice(0,10).map(e=>({path:new URL(e.name).pathname,bytes:e.transferSize,ms:round(e.duration)}))};})())`}));
        const row={profile:profile.name,conditions:profile,completed:ready,...JSON.parse(metrics)};
        results.push(row);
        console.log("STOREFRONT_PERF "+JSON.stringify(row));
        if(!ready)process.exitCode=1;
      }finally{socket.close();await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`).catch(()=>{});}
    }
  }finally{chrome.kill();await writeFile(path.join(qaDir,"metrics.json"),JSON.stringify(results,null,2));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
