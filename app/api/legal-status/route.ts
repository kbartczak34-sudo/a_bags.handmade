import { getPublicLegalConfig } from "../../../lib/legal-config";
import { getStripeKeyMode, isStripeLiveWebhookReady } from "../../../lib/stripe";

export const dynamic = "force-dynamic";

export async function GET() {
  const legal = getPublicLegalConfig();
  const onlineCheckoutAvailable =
    legal.launchReady && getStripeKeyMode() === "live" && isStripeLiveWebhookReady();
  return Response.json({ ...legal, onlineCheckoutAvailable }, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
