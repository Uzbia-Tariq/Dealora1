import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/requestAuth";
import { verifySameOrigin } from "@/lib/security";
import { getPersistenceStatus, repoGetWishlist, repoToggleWishlist } from "@/lib/store";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ items: [] });
  const items = await repoGetWishlist(user.id);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  if (!getPersistenceStatus().ready) {
    return NextResponse.json(
      { error: "Production database (DATABASE_URL) is not configured." },
      { status: 503 }
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to save items to your wishlist." }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { productId?: string };
  if (!body.productId) {
    return NextResponse.json({ error: "productId is required." }, { status: 400 });
  }
  const result = await repoToggleWishlist(user.id, body.productId);
  return NextResponse.json(result);
}
