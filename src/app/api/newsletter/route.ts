import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp, verifySameOrigin } from "@/lib/security";
import { getPersistenceStatus, repoAddNewsletterEmail } from "@/lib/store";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const limit = checkRateLimit(`newsletter:${getClientIp(req)}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }
  if (!getPersistenceStatus().ready) {
    return NextResponse.json(
      { error: "Production database (DATABASE_URL) is not configured." },
      { status: 503 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { email?: string };
  const email = body.email?.trim().toLowerCase() ?? "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  await repoAddNewsletterEmail(email);

  return NextResponse.json({
    ok: true,
    message: "Subscribed to DEALORA verified deal alerts and weekly shopping intelligence.",
  });
}
