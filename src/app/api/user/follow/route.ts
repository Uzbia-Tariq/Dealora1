import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/requestAuth";
import { verifySameOrigin } from "@/lib/security";
import { getPersistenceStatus, repoGetFollowedBrands, repoToggleFollowBrand } from "@/lib/store";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ brands: [] });
  const brands = await repoGetFollowedBrands(user.id);
  return NextResponse.json({ brands });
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
    return NextResponse.json({ error: "Sign in to follow brands." }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { brandSlug?: string };
  if (!body.brandSlug) {
    return NextResponse.json({ error: "brandSlug is required." }, { status: 400 });
  }
  const result = await repoToggleFollowBrand(user.id, body.brandSlug);
  return NextResponse.json(result);
}
