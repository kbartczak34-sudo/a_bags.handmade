import { isAdminRequest } from "../../../../lib/admin-auth";
import { listDesignInquiries, updateDesignInquiry } from "../../../../lib/design-studio";
export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(request:Request) {
  if (!isAdminRequest(request)) return json({error:"Brak dostępu."},403);
  try { return json({inquiries:await listDesignInquiries()}); } catch { return json({error:"Nie udało się pobrać zgłoszeń."},503); }
}
export async function PATCH(request:Request) {
  if (!isAdminRequest(request)) return json({error:"Brak dostępu."},403);
  try {
    const b=await request.json();
    if (!b||typeof b.id!=="string"||typeof b.status!=="string"||(b.quoteCents!==null&&typeof b.quoteCents!=="number")) return json({error:"Nieprawidłowe dane."},400);
    return await updateDesignInquiry(b.id,b.status,b.quoteCents)?json({ok:true}):json({error:"Nieprawidłowa wycena lub status."},400);
  } catch { return json({error:"Nie udało się zapisać zmian."},503); }
}
