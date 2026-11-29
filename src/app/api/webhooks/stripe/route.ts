// POST /api/webhooks/stripe — the only place Circle memberships change for paying users.
import { applyPaymentEvent } from "@/server/membership";
import { getPaymentProvider } from "@/server/payments/stripe";

export async function POST(req: Request) {
  const raw = await req.text();
  let event;
  try {
    event = await getPaymentProvider().parseWebhook(raw, req.headers.get("stripe-signature"));
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  if (event) await applyPaymentEvent(event);
  return Response.json({ received: true });
}
