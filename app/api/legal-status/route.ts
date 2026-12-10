import { storefrontSalesPaused } from "../../../lib/storefront-sales-mode";
import { getPublicLegalConfig } from "../../../lib/legal-config";
import { getStripeKeyMode, isStripeLiveWebhookReady } from "../../../lib/stripe";

export const dynamic = "force-dynamic";

export async function GET() {
  const legal = getPublicLegalConfig();
  const onlineCheckoutAvailable =
    !storefrontSalesPaused && legal.launchReady && getStripeKeyMode() === "live" && isStripeLiveWebhookReady();
  return Response.json({ ...legal, onlineSalesPaused: storefrontSalesPaused, onlineCheckoutAvailable }, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
