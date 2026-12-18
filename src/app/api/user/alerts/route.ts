import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/requestAuth";
import { verifySameOrigin } from "@/lib/security";
import {
  getPersistenceStatus,
  repoCreateNotification,
  repoCreatePriceAlert,
  repoDeletePriceAlert,
  repoGetAlertsAndNotifications,
  repoGetProductById,
  repoMarkNotificationsRead,
} from "@/lib/store";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ alerts: [], notifications: [] });
  const data = await repoGetAlertsAndNotifications(user.id);
  return NextResponse.json(data);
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
    return NextResponse.json({ error: "Sign in to create price alerts." }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: "create_alert" | "delete_alert" | "mark_notifications_read";
    productId?: string;
    targetPricePkr?: number;
    alertId?: string;
  };

  if (body.action === "mark_notifications_read") {
    await repoMarkNotificationsRead(user.id);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "delete_alert" && body.alertId) {
    await repoDeletePriceAlert(user.id, body.alertId);
    return NextResponse.json({ ok: true });
  }

  if (!body.productId || !body.targetPricePkr || body.targetPricePkr <= 0) {
    return NextResponse.json({ error: "Valid productId and targetPricePkr required." }, { status: 400 });
  }

  const product = await repoGetProductById(body.productId);
  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  const triggered = product.currentPricePkr <= body.targetPricePkr;
  const alertId = `alert-${crypto.randomUUID()}`;
  const nowIso = new Date().toISOString();

  await repoCreatePriceAlert({
    id: alertId,
    userId: user.id,
    productId: product.id,
    targetPricePkr: Math.round(body.targetPricePkr),
    createdAt: nowIso,
    triggered,
  });

  if (triggered) {
    await repoCreateNotification({
      id: `notif-${crypto.randomUUID()}`,
      userId: user.id,
      title: `Price Target Already Met: ${product.title}`,
      body: `Current price is Rs. ${product.currentPricePkr.toLocaleString("en-PK")}.`,
      href: `/products/${product.id}`,
      createdAt: nowIso,
      read: false,
      kind: "price_drop",
    });
  }

  return NextResponse.json({ ok: true, id: alertId, triggered });
}
