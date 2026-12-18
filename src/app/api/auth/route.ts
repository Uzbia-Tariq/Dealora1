import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  buildCookieOptions,
  hashPassword,
  SESSION_COOKIE_NAME,
  signSessionToken,
  toPublicUser,
  verifyPassword,
} from "@/lib/auth";
import { getCurrentSession } from "@/lib/requestAuth";
import { checkRateLimit, getClientIp, isStrongPassword, verifySameOrigin } from "@/lib/security";
import {
  getPersistenceStatus,
  repoCreateNotification,
  repoCreateSession,
  repoCreateUser,
  repoFindUserByEmail,
  repoGetAlertsAndNotifications,
  repoGetFollowedBrands,
  repoGetWishlist,
  repoRevokeSession,
} from "@/lib/store";
import { UserAccount } from "@/types/dealora";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  const [wishlistIds, followedBrandSlugs, { alerts, notifications }] = await Promise.all([
    repoGetWishlist(session.user.id),
    repoGetFollowedBrands(session.user.id),
    repoGetAlertsAndNotifications(session.user.id),
  ]);

  return NextResponse.json({
    user: session.user,
    wishlistIds,
    followedBrandSlugs,
    priceAlerts: alerts,
    notifications,
  });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`auth:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many authentication attempts. Try again in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: "login" | "register" | "logout";
    name?: string;
    email?: string;
    password?: string;
  };

  if (body.action === "logout") {
    const current = await getCurrentSession();
    if (current) {
      await repoRevokeSession(current.sessionId);
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  const persistence = getPersistenceStatus();
  if (!persistence.ready) {
    return NextResponse.json(
      { error: "Production database (DATABASE_URL) is not configured." },
      { status: 503 }
    );
  }

  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Valid email address is required." }, { status: 400 });
  }

  if (body.action === "register") {
    const strength = isStrongPassword(password);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.reason }, { status: 400 });
    }

    const name = (body.name?.trim() || email.split("@")[0]).slice(0, 80);
    const existing = await repoFindUserByEmail(email);
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const newUser: UserAccount = {
      id: `usr-${crypto.randomUUID()}`,
      name,
      email,
      passwordHash: hashPassword(password),
      role: "shopper",
      tokenVersion: 1,
      createdAt: new Date().toISOString(),
    };

    await repoCreateUser(newUser);
    await repoCreateNotification({
      id: `notif-${crypto.randomUUID()}`,
      userId: newUser.id,
      title: "Welcome to DEALORA",
      body: "Follow your favorite Pakistani brands or set price alerts on tracked items.",
      href: "/brands",
      createdAt: new Date().toISOString(),
      read: false,
      kind: "system",
    });

    const session = await repoCreateSession(newUser.id, newUser.tokenVersion, 24);
    const token = signSessionToken({
      sid: session.id,
      userId: newUser.id,
      role: "shopper",
      tokenVersion: newUser.tokenVersion,
    });
    const res = NextResponse.json({ user: toPublicUser(newUser) });
    res.cookies.set(SESSION_COOKIE_NAME, token, buildCookieOptions("shopper"));
    return res;
  }

  // Login
  if (!password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }
  const found = await repoFindUserByEmail(email);
  if (!found || !verifyPassword(password, found.passwordHash)) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  const ttlHours = found.role === "admin" ? 8 : 24;
  const session = await repoCreateSession(found.id, found.tokenVersion, ttlHours);
  const token = signSessionToken({
    sid: session.id,
    userId: found.id,
    role: found.role,
    tokenVersion: found.tokenVersion,
  });

  const res = NextResponse.json({ user: toPublicUser(found) });
  res.cookies.set(SESSION_COOKIE_NAME, token, buildCookieOptions(found.role));
  return res;
}
