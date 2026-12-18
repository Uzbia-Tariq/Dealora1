import { NextRequest, NextResponse } from "next/server";
import { runShoppingAssistant } from "@/lib/assistant/shoppingAssistant";
import { checkRateLimit, getClientIp, verifySameOrigin } from "@/lib/security";
import { repoGetBrands, repoGetOffers, repoGetProducts } from "@/lib/store";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const limit = checkRateLimit(`assistant:${getClientIp(req)}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { message?: string };
  const message = body.message?.trim();
  if (!message) {
    return NextResponse.json({ error: "Please enter a shopping question." }, { status: 400 });
  }
  if (message.length > 500) {
    return NextResponse.json({ error: "Query must be 500 characters or fewer." }, { status: 400 });
  }

  const [products, offers, brands] = await Promise.all([
    repoGetProducts(),
    repoGetOffers(),
    repoGetBrands(),
  ]);
  const reply = runShoppingAssistant(message, products, offers, brands);
  return NextResponse.json(reply);
}
