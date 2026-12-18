import crypto from "crypto";
import { PublicUser, UserAccount } from "@/types/dealora";

export const SESSION_COOKIE_NAME = "dealora_session_v2";
// Global session epoch bumped during security rotation to invalidate all pre-rotation tokens.
export const SESSION_EPOCH = 2;

const globalForAuth = globalThis as unknown as { __dealoraDevSecret?: string };

function getSessionSecret(): string {
  const configured = process.env.DEALORA_SESSION_SECRET?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "FATAL SECURITY ERROR: DEALORA_SESSION_SECRET (min 32 chars) must be set in production."
    );
  }
  if (!globalForAuth.__dealoraDevSecret) {
    globalForAuth.__dealoraDevSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForAuth.__dealoraDevSecret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return `scrypt2:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length === 3 && parts[0] === "scrypt2") {
    const [, salt, keyHex] = parts;
    const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  }
  if (parts.length === 2) {
    const [salt, keyHex] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  }
  return false;
}

export function toPublicUser(user: UserAccount): PublicUser {
  return {
    id: user.id,
    name: user.email ? user.name : "User",
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export interface SessionPayload {
  sid: string;
  userId: string;
  role: "shopper" | "admin";
  tokenVersion: number;
  epoch: number;
  exp: number;
}

export function signSessionToken(
  payload: Omit<SessionPayload, "exp" | "epoch">,
  ttlHours?: number
): string {
  const effectiveTtlHours = ttlHours ?? (payload.role === "admin" ? 8 : 24);
  const fullPayload: SessionPayload = {
    ...payload,
    epoch: SESSION_EPOCH,
    exp: Date.now() + effectiveTtlHours * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (
      !parsed.sid ||
      !parsed.userId ||
      !parsed.exp ||
      parsed.epoch !== SESSION_EPOCH ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildCookieOptions(role: "shopper" | "admin") {
  const maxAgeSeconds = role === "admin" ? 60 * 60 * 8 : 60 * 60 * 24;
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
