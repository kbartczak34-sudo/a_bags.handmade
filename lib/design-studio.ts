import { getRuntimeBindings } from "./runtime-env";
import { getBagBuilderSettings, normalizeBagBuilderProjectConfig, isBagBuilderProjectCompatible, calculateBagBuilderProjectCents } from "./bag-builder-settings";
import { listStorefrontProducts } from "./products";

export const PROJECT_ID = /^AB3D-[0-9a-f-]{36}$/;
export const REQUEST_ID = /^ABQ-[0-9a-f-]{36}$/;
type Project = { id: string; selection: string; model_id: string; estimate_cents: number | null; created_at: string };
type Inquiry = { id: string; project_id: string; email: string; note: string; status: string; quote_cents: number | null; created_at: string };
function db() { const binding = getRuntimeBindings().DB; if (!binding) throw new Error("Database unavailable"); return binding; }
let ready: Promise<void> | null = null;
async function ensure() {
  ready ??= (async () => { const d = db(); await d.batch([
    d.prepare("CREATE TABLE IF NOT EXISTS design_studio_projects (id TEXT PRIMARY KEY, selection TEXT NOT NULL, model_id TEXT NOT NULL, estimate_cents INTEGER, created_at TEXT NOT NULL)"),
    d.prepare("CREATE TABLE IF NOT EXISTS design_studio_inquiries (id TEXT PRIMARY KEY, project_id TEXT NOT NULL, email TEXT NOT NULL, note TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', quote_cents INTEGER, created_at TEXT NOT NULL, UNIQUE(project_id,email), FOREIGN KEY(project_id) REFERENCES design_studio_projects(id))"),
    d.prepare("CREATE INDEX IF NOT EXISTS design_studio_inquiries_created ON design_studio_inquiries(created_at)")
  ]); })();
  try { await ready; } catch (e) { ready = null; throw e; }
}
export async function saveDesignProject(raw: unknown, modelId: string) {
  const selection = normalizeBagBuilderProjectConfig(raw);
  if (!selection) return null;
  const settings = await getBagBuilderSettings();
  if (!isBagBuilderProjectCompatible(selection, settings)) return null;
  let estimate = calculateBagBuilderProjectCents(selection, settings);
  if (!settings.pricingEnabled) estimate = null;
  if (modelId) {
    const product = (await listStorefrontProducts()).find(p => p.id === modelId);
    if (!product) return null;
    const base = settings.familyBaseCents[selection.family];
    estimate = estimate === null || base === null ? null : product.unitAmount + estimate - base;
  }
  if (estimate !== null && (!Number.isSafeInteger(estimate) || estimate <= 0)) estimate = null;
  await ensure();
  const id = "AB3D-" + crypto.randomUUID();
  await db().prepare("INSERT INTO design_studio_projects (id,selection,model_id,estimate_cents,created_at) VALUES (?,?,?,?,?)")
    .bind(id, JSON.stringify(selection), modelId, estimate, new Date().toISOString()).run();
  return { id, estimateCents: estimate };
}
export async function getDesignProject(id: string) {
  if (!PROJECT_ID.test(id)) return null;
  await ensure();
  return db().prepare("SELECT id,selection,model_id,estimate_cents,created_at FROM design_studio_projects WHERE id = ?").bind(id).first<Project>();
}
export function designProjectLink(project: Project) {
  const s = normalizeBagBuilderProjectConfig(JSON.parse(project.selection));
  if (!s) throw new Error("Invalid saved project");
  const params = new URLSearchParams({ projekt: ["v1",s.family,s.color.replace(/^#/,""),s.stitch,s.flap,s.handles,s.strap,s.hardware,s.accent].join(".") });
  if (project.model_id) params.set("model",project.model_id);
  return "/?" + params.toString() + "#personalizacja";
}
export async function submitDesignInquiry(projectId: string, email: string, note: string) {
  if (!await getDesignProject(projectId)) return null;
  const id = "ABQ-" + crypto.randomUUID();
  await db().prepare("INSERT INTO design_studio_inquiries (id,project_id,email,note,status,created_at) VALUES (?,?,?,?,'new',?) ON CONFLICT(project_id,email) DO NOTHING")
    .bind(id,projectId,email,note,new Date().toISOString()).run();
  // Do not expose an existing request identifier to an unauthenticated caller.
  return { accepted: true };
}
export async function listDesignInquiries() {
  await ensure();
  return (await db().prepare("SELECT i.*,p.selection,p.model_id,p.estimate_cents FROM design_studio_inquiries i JOIN design_studio_projects p ON p.id=i.project_id ORDER BY i.created_at DESC LIMIT 200").all<Inquiry & Pick<Project,"selection"|"model_id"|"estimate_cents">>()).results;
}
export async function updateDesignInquiry(id: string, status: string, quote: number | null) {
  if (!REQUEST_ID.test(id) || !["new","review","quoted","accepted","closed"].includes(status)) return false;
  if (quote !== null && (!Number.isSafeInteger(quote) || quote < 1 || quote > 100000000)) return false;
  if ((status === "quoted" || status === "accepted") && quote === null) return false;
  await ensure();
  const result = await db().prepare("UPDATE design_studio_inquiries SET status=?,quote_cents=? WHERE id=?").bind(status,quote,id).run() as {meta?:{changes?:number}};
  return Boolean(result.meta?.changes);
}
