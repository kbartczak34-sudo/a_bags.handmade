"use client";
import { useEffect,useState,useRef } from "react";
import { createPortal } from "react-dom";
import { useBagBuilderClientState,toBagBuilderDraftConfig,isBagBuilderDraftConfigComplete } from "./bag-builder-config-store";
const money=new Intl.NumberFormat("pl-PL",{style:"currency",currency:"PLN"});
type Saved={id:string;estimateCents:number|null;signature:string};
export default function DesignStudio(){
  const {config,invalidKeys,photoTrueActive}=useBagBuilderClientState();
  const [mount,setMount]=useState<HTMLElement|null>(null);
  const [saved,setSaved]=useState<Saved|null>(null);
  const [email,setEmail]=useState("");
  const [note,setNote]=useState("");
  const [pending,setPending]=useState(false);
  const [status,setStatus]=useState("");
  const busy=useRef(false);
  const selection=toBagBuilderDraftConfig(config);
  const modelId=photoTrueActive?config.baseProductId:"";
  const signature=JSON.stringify([selection,modelId]);
  const ready=!invalidKeys.length&&isBagBuilderDraftConfigComplete(selection)&&(!photoTrueActive||Boolean(modelId));
  const active=saved?.signature===signature?saved:null;
  useEffect(()=>{
    const attach=()=>{
      const actions=document.querySelector<HTMLElement>(".abags-builder-controls .abags-builder-actions");
      if(!actions){setMount(null);return;}
      let el=actions.parentElement?.querySelector<HTMLElement>("[data-design-studio]");
      if(!el){el=document.createElement("div");el.dataset.designStudio="true";actions.insertAdjacentElement("afterend",el);}
      setMount(el);
    };
    let frame=0;
    attach();
    const observer=new MutationObserver(()=>{
      if(frame)return;
      frame=window.requestAnimationFrame(()=>{frame=0;attach();});
    });
    observer.observe(document.body,{childList:true,subtree:true});
    return()=>{observer.disconnect();if(frame)window.cancelAnimationFrame(frame);document.querySelector("[data-design-studio]")?.remove();};
  },[]);
  async function post(data:unknown){
    const controller=new AbortController();
    const timer=window.setTimeout(()=>controller.abort(),20000);
    let res:Response;
    let result;
    try{
      res=await fetch("/api/configurator/projects",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:controller.signal});
      result=await res.json();
    }catch(error){
      if(controller.signal.aborted)throw new Error("Serwer nie odpowiedział na czas. Zapis mógł zostać wykonany; nie ponawiaj zgłoszenia automatycznie.");
      throw error;
    }finally{window.clearTimeout(timer);}
    if(!res.ok)throw new Error(result.error||"Nie udało się zapisać.");
    return result;
  }
  async function perform(action:"save"|"submit"){
    if(!ready||busy.current)return;
    busy.current=true;setPending(true);setStatus("");
    try{
      const project=active??{...await post({action:"save",config:selection,modelId}),signature} as Saved;
      setSaved(project);
      if(action==="submit"){
        await post({action:"submit",id:project.id,email,note});
        setStatus("Projekt przekazany do pracowni. Wycena wymaga potwierdzenia. To nie jest jeszcze zamówienie płatne.");
      }else setStatus("Projekt zapisany w bazie.");
    }catch(e){setStatus(e instanceof Error?e.message:"Wystąpił błąd.");}
    finally{busy.current=false;setPending(false);}
  }
  if(!mount)return null;
  const link=active?"/api/configurator/projects?id="+encodeURIComponent(active.id):"";
  return createPortal(<section className="abags-builder-summary" aria-label="A-Bags Design Studio" style={{display:"grid",gap:"0.75rem",marginTop:"1rem"}}>
    <h3>A-Bags Design Studio</h3>
    <p>Zapisz konfigurację 3D, wróć do niej na innym urządzeniu lub poproś pracownię o indywidualną wycenę.</p>
    <button type="button" disabled={!ready||pending||Boolean(active)} onClick={()=>void perform("save")}>Zapisz projekt online</button>
    {active&&<div><strong>Numer projektu: {active.id}</strong><p>{active.estimateCents===null?"Wycena indywidualna":"Cena orientacyjna: "+money.format(active.estimateCents/100)}</p><a href={link} target="_blank" rel="noopener noreferrer">Otwórz zapisany projekt</a><p><label>Link do udostępnienia <input readOnly value={window.location.origin+link} onFocus={e=>e.currentTarget.select()} style={{width:"100%"}}/></label></p></div>}
    <form onSubmit={e=>{e.preventDefault();void perform("submit");}} style={{display:"grid",gap:"0.5rem"}}>
      <label>E-mail do kontaktu <input type="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>
      <label>Uwagi dla pracowni (opcjonalnie)<textarea maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} /></label>
      <small>Dane posłużą do obsługi zapytania. Nie pobieramy płatności na tym etapie.</small>
      <button type="submit" disabled={!ready||pending}>Przekaż projekt do pracowni i poproś o wycenę</button>
    </form>
    <p role="status" aria-live="polite">{status}</p>
  </section>,mount);
}
