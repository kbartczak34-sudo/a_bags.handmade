import { findVisibleProductsByIds } from "../../../lib/products";
import { productPath, storefrontOrigin } from "../../../lib/product-url";
import type { CatalogProduct } from "../../../lib/catalog";
import { getSiteContentPayload } from "../../../lib/site-content";
import { catalogAvailabilityLabels, defaultSiteContent, type CatalogAttributes } from "../../../lib/site-content-shared";

import { storefrontSalesNotice, storefrontSalesPaused } from "../../../lib/storefront-sales-mode";

export const dynamic = "force-dynamic";

function escapeHtml(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function respond(title: string, head: string, main: string, status = 200) {
  const html = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)} | A-Bags Handmade</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/product-sheet.css">${head}</head><body>
    <header><a class="wordmark" href="/">a_bags.<small>handmade</small></a><a href="/#kolekcja">Kolekcja Agaty</a></header>
    <main>${main}</main><footer>Copyright 2026 a_bags.handmade All rights reserved<br>Full-Stack/all-in-one Developer: Klaudia Weronika Bartczak</footer></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

function productPage(product: CatalogProduct, details: CatalogAttributes | undefined, contact: string) {
  const name = escapeHtml(product.name);
  const description = escapeHtml(product.detail || "Ręcznie szydełkowana torebka z pracowni Agaty.");
  const url = escapeHtml(storefrontOrigin + productPath(product.id));
  const price = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" }).format(product.price);
  const photo = product.imageUrl ? escapeHtml(product.imageUrl) : "";
  const id = encodeURIComponent(product.id);
  const availability = details?.availability;
  const displayAvailability = availability ? catalogAvailabilityLabels[availability] : "Do potwierdzenia w pracowni";
  const leadTime = availability === "ready" || availability === "made_to_order" ? details?.leadTime : "";
  const leadLabel = availability === "made_to_order" ? "Czas wykonania" : "Termin wysyłki";
  const contactHref = `mailto:${encodeURIComponent(contact).replace("%40", "@")}?subject=${encodeURIComponent("Pytanie o dostępność: " + product.name)}&body=${encodeURIComponent("Dzień dobry, chciałabym zapytać o ten model i termin wysyłki: " + storefrontOrigin + productPath(product.id))}`;
  const facts = [["Wymiary", details?.dimensions], ["Kolor", details?.color], ["Fason", details?.shape],
    ["Uchwyty", details?.handles], ["Klapa", details?.flap], ["Splot", product.stitchType], ["Materiały", product.materials], ["Pielęgnacja", product.careInstructions],
    ["Identyfikator", product.productIdentifier], ["Partia", product.batchCode], ["Bezpieczeństwo", product.safetyInfo]].filter(([, value]) => value?.trim());
  const head = `<link rel="canonical" href="${url}"><meta name="description" content="${description}"><meta property="og:type" content="product">
    <meta property="og:locale" content="pl_PL"><meta property="og:site_name" content="A-Bags Handmade"><meta property="og:url" content="${url}">
    <meta property="product:price:amount" content="${(product.unitAmount / 100).toFixed(2)}"><meta property="product:price:currency" content="PLN">
    <meta property="og:title" content="${name}"><meta property="og:description" content="${description}">
    <meta name="twitter:card" content="${photo ? "summary_large_image" : "summary"}">
    ${photo ? `<meta property="og:image" content="${storefrontOrigin}${photo}"><meta property="og:image:alt" content="${name}">` : ""}`;
  return respond(product.name, head, `<article class="sheet">
    ${photo ? `<figure><img src="${photo}" alt="${name}" fetchpriority="high"></figure>` : ""}
    <div class="copy"><p class="eyebrow">Z kolekcji Agaty</p><h1>${name}</h1><p class="price">${price}</p><p>${description}</p>
    <section class="availability" aria-labelledby="availability-heading">
    <h2 id="availability-heading">Dostępność</h2>
    <p><strong>${displayAvailability}</strong>${leadTime ? `<br><span>${leadLabel}: ${escapeHtml(leadTime)}</span>` : ""}</p>
    ${storefrontSalesPaused ? `<p>${storefrontSalesNotice}. Zapytanie nie jest zamówieniem.</p>` : ""}
    <a class="cta" href="${escapeHtml(contactHref)}">Zapytaj pracownię o ten model</a>
    </section>
    <div class="actions"><a href="/?wybierz=${id}#kolekcja">${storefrontSalesPaused ? "Zobacz ten model w kolekcji" : "Wybierz ten model w sklepie"}</a>
    ${photo ? `<a href="/#detale/${id}/2/50/50">Obejrzyj splot pod lupą</a>` : ""}</div>
    ${facts.length ? `<dl>${facts.map(([label, value]) => `<dt>${label}</dt><dd>${escapeHtml(value ?? "")}</dd>`).join("")}</dl>` : ""}
    <details><summary>Udostępnij model</summary><div id="share-tools"></div><label>Link do tej torebki<input type="url" readonly value="${url}"></label>
    <a href="mailto:?subject=${encodeURIComponent(product.name)}&amp;body=${encodeURIComponent(storefrontOrigin + productPath(product.id))}">Wyślij link e-mailem</a></details>
    <a class="safety" href="/bezpieczenstwo-produktow">Informacje o bezpieczeństwie produktów</a></div></article><script defer src="/product-share.js"></script>`);
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const product = id.length <= 80 ? (await findVisibleProductsByIds([id])).get(id) : undefined;
    if (product) {
      const content = await getSiteContentPayload().then((payload) => payload.content, () => defaultSiteContent);
      const attributes = content.shopping.attributes;
      return productPage(product, Object.hasOwn(attributes, id) ? attributes[id] : undefined, content.contact.email);
    }
    return respond("Model poza kolekcją", '<meta name="robots" content="noindex">', '<section><h1>Model poza kolekcją</h1><a href="/#kolekcja">Zobacz aktualne torebki</a></section>', 404);
  } catch {
    return respond("Karta chwilowo niedostępna", '<meta name="robots" content="noindex">', '<section><h1>Karta chwilowo niedostępna</h1><p>Spróbuj odświeżyć stronę za chwilę.</p><a href="/#kolekcja">Wróć do kolekcji</a></section>', 503);
  }
}
