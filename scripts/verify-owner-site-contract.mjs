import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const requireValid = (condition, message) => { if (!condition) throw new Error(message); };

export function verifyOwnerSiteContract(payload) {
  requireValid(record(payload) && record(payload.content), "Missing site-content payload");
  requireValid(typeof payload.revision === "string" && payload.revision.length > 0 && payload.revision.length <= 128, "Missing content revision");
  requireValid(typeof payload.heroImageUrl === "string" && payload.heroImageUrl.startsWith("/") && !payload.heroImageUrl.startsWith("//"), "Invalid hero image path");
  const shopping = payload.content.shopping;
  requireValid(record(shopping) && typeof shopping.visible === "boolean", "Missing shopping settings");
  for (const field of ["atelierTitle", "atelierDescription", "delivery", "care", "faqQuestion", "faqAnswer"]) {
    requireValid(typeof shopping[field] === "string", "Invalid shopping field: " + field);
  }
  requireValid(record(shopping.attributes), "Missing catalog attributes map");
  for (const [id, attributes] of Object.entries(shopping.attributes)) {
    requireValid(id.length > 0 && record(attributes), "Invalid catalog attribute entry");
    for (const field of ["color", "shape", "handles", "flap"]) {
      requireValid(typeof attributes[field] === "string", "Invalid catalog attribute: " + field);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    verifyOwnerSiteContract(JSON.parse(readFileSync(process.argv[2], "utf8")));
  } catch (error) {
    console.error("Owner site-content contract failed:", error.message);
    process.exitCode = 1;
  }
}
