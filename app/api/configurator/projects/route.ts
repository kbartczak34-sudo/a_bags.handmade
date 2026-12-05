import { saveDesignProject, getDesignProject, designProjectLink, submitDesignInquiry, PROJECT_ID } from "../../../../lib/design-studio";
import { consumeCustomerCaseSubmission } from "../../../../lib/customer-cases";
export const dynamic = "force-dynamic";
const json = (data: unknown, status=200) => Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!PROJECT_ID.test(id)) return json({error:"Nieprawidłowy numer projektu."},400);
  try {
    const project = await getDesignProject(id);
    if (!project) return json({error:"Nie znaleziono projektu."},404);
    return new Response(null,{status:303,headers:{Location:designProjectLink(project),"Cache-Control":"no-store"}});
  } catch { return json({error:"Nie udało się otworzyć projektu."},503); }
}
export async function POST(request: Request) {
  try {
    const raw = await request.text();
    if (raw.length > 8000) return json({error:"Zbyt duże zgłoszenie."},413);
    let b: Record<string,unknown>;
    try { b=JSON.parse(raw); } catch { return json({error:"Nieprawidłowe dane."},400); }
    if (!b || typeof b!=="object" || Array.isArray(b)) return json({error:"Nieprawidłowe dane."},400);
    if (b.action !== "save" && b.action !== "submit") return json({error:"Nieprawidłowa operacja."},400);
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    const digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode("design-studio:"+b.action+":"+ip));
    const rate = await consumeCustomerCaseSubmission(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join(""));
    if (!rate.allowed) return json({error:"Zbyt wiele prób. Spróbuj ponownie później."},429);
    if (b.action === "submit") {
      const email=typeof b.email==="string"?b.email.trim().toLowerCase():"";
      const note=typeof b.note==="string"?b.note.trim():"";
      const id=typeof b.id==="string"?b.id:"";
      if (!PROJECT_ID.test(id)||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||note.length>1000) return json({error:"Sprawdź dane kontaktowe i projekt."},400);
      if (!await submitDesignInquiry(id,email,note)) return json({error:"Projekt nie istnieje."},404);
      return json({ok:true},201);
    }
    const modelId=typeof b.modelId==="string"?b.modelId:"";
    if (modelId.length>160) return json({error:"Nieprawidłowy model."},400);
    const project=await saveDesignProject(b.config,modelId);
    return project?json(project,201):json({error:"Sprawdź kompletność i zgodność konfiguracji."},400);
  } catch { return json({error:"Nie udało się zapisać danych. Spróbuj ponownie."},503); }
}
