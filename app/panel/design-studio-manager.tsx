"use client";
import {useEffect,useState} from "react";
type Inquiry={id:string;project_id:string;email:string;note:string;status:string;quote_cents:number|null;estimate_cents:number|null;model_id:string;selection:string;created_at:string};
const money=new Intl.NumberFormat("pl-PL",{style:"currency",currency:"PLN"});
const statuses=[["new","Nowe"],["review","Weryfikacja"],["quoted","Wycenione"],["accepted","Zaakceptowane"],["closed","Zamknięte"]];
function Row({row,onRefresh}:{row:Inquiry;onRefresh:()=>void}){
  const [status,setStatus]=useState(row.status);
  const [quote,setQuote]=useState(row.quote_cents===null?"":(row.quote_cents/100).toFixed(2));
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  async function save(){
    const value=quote.trim()===""?null:Math.round(Number(quote)*100);
    if(value!==null&&(!Number.isSafeInteger(value)||value<1)){setMessage("Podaj prawidłową kwotę.");return;}
    setBusy(true);setMessage("");
    try{const r=await fetch("/api/admin/design-studio",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:row.id,status,quoteCents:value})});const p=await r.json();if(!r.ok)throw new Error(p.error);setMessage("Zapisano.");onRefresh();}
    catch(e){setMessage(e instanceof Error?e.message:"Błąd.");}finally{setBusy(false);}
  }
  return <article className="abags-builder-summary" style={{display:"grid",gap:".5rem",padding:"1rem",marginBottom:"1rem"}}>
    <strong>{row.project_id}</strong><small>{row.created_at} · {row.id}</small>
    <a href={"/api/configurator/projects?id="+encodeURIComponent(row.project_id)} target="_blank" rel="noopener noreferrer">Otwórz konfigurację 3D ↗</a>
    <div>Model: {row.model_id||"Fason bazowy"} · {row.email}</div>
    <p style={{overflowWrap:"anywhere"}}>{row.note||"Brak dodatkowych uwag."}</p>
    <details><summary>Specyfikacja projektu</summary><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{JSON.stringify(JSON.parse(row.selection),null,2)}</pre></details>
    <div>{row.estimate_cents===null?"Wycena indywidualna":"Szacunek: "+money.format(row.estimate_cents/100)}</div>
    <label>Wycena końcowa brutto (PLN) <input type="number" min=".01" max="1000000" step=".01" value={quote} onChange={e=>setQuote(e.target.value)}/></label>
    <label>Status <select value={status} onChange={e=>setStatus(e.target.value)}>{statuses.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
    <button type="button" disabled={busy} onClick={()=>void save()}>Zapisz wycenę i status</button>
    <a href={"mailto:"+encodeURIComponent(row.email)+"?subject="+encodeURIComponent("Wycena A-Bags "+row.project_id)}>Odpowiedz klientowi e-mailem</a>
    <span role="status">{message}</span>
  </article>;
}
export default function DesignStudioManager(){
  const [rows,setRows]=useState<Inquiry[]>([]);
  const [message,setMessage]=useState("Ładowanie…");
  async function refresh(){try{const r=await fetch("/api/admin/design-studio",{cache:"no-store"});const p=await r.json();if(!r.ok)throw new Error(p.error);setRows(p.inquiries);setMessage(p.inquiries.length?"":"Brak zgłoszeń.");}catch(e){setMessage(e instanceof Error?e.message:"Błąd pobierania.");}}
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/admin/design-studio",{cache:"no-store",signal:controller.signal})
      .then(async r=>{const p=await r.json();if(!r.ok)throw new Error(p.error);return p.inquiries as Inquiry[];})
      .then(items=>{if(!controller.signal.aborted){setRows(items);setMessage(items.length?"":"Brak zgłoszeń.");}})
      .catch(e=>{if(!controller.signal.aborted)setMessage(e instanceof Error?e.message:"Błąd pobierania.");});
    return ()=>controller.abort();
  },[]);
  return <section><h2>Projekty 3D i indywidualne wyceny</h2><p>Zapytania klientów niezależne od płatności. Przed przyjęciem zamówienia potwierdź wykonalność, cenę i termin.</p><button type="button" onClick={()=>void refresh()}>Odśwież</button><p role="status">{message}</p>{rows.map(row=><Row key={row.id} row={row} onRefresh={()=>void refresh()}/>)}</section>;
}
