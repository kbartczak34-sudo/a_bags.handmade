import type { SiteContentPayload } from "../lib/site-content-shared";

let pending: Promise<SiteContentPayload> | undefined;

// Share only overlapping loads. Reopening or reloading still sees owner edits.
export function fetchPublicSiteContent(): Promise<SiteContentPayload> {
  if (pending) return pending;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  const request = fetch("/api/site-content", { cache: "no-store", signal: controller.signal })
    .then(async (response) => {
      if (!response.ok) throw new Error("Nie udało się wczytać treści strony.");
      const data = await response.json() as SiteContentPayload;
      if (!data?.content || typeof data.heroImageUrl !== "string") {
        throw new Error("Niepoprawna treść strony.");
      }
      return data;
    })
    .finally(() => {
      clearTimeout(timer);
      if (pending === request) pending = undefined;
    });
  pending = request;
  return request;
}
