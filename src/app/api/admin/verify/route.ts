import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/requestAuth";
import { verifySameOrigin } from "@/lib/security";
import { setOfferVerification } from "@/lib/store";
import { VerificationStatus } from "@/types/dealora";

const VALID_STATUSES: VerificationStatus[] = [
  "verified",
  "unverified",
  "expired",
  "unable_to_verify",
];

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin privileges required." }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    offerId?: string;
    status?: VerificationStatus;
  };

  if (!body.offerId || !body.status || !VALID_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "Invalid offerId or verification status." }, { status: 400 });
  }

  const updated = await setOfferVerification(body.offerId, body.status);
  if (!updated) {
    return NextResponse.json({ error: "Offer not found." }, { status: 404 });
  }

  return NextResponse.json({ offer: updated });
}
