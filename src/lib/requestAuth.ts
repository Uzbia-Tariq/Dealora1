import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, toPublicUser, verifySessionToken } from "@/lib/auth";
import { repoFindUserById, repoGetActiveSession } from "@/lib/store";
import { PublicUser } from "@/types/dealora";

export async function getCurrentSession(): Promise<{
  user: PublicUser;
  sessionId: string;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const activeSession = await repoGetActiveSession(payload.sid);
  if (!activeSession || activeSession.userId !== payload.userId) {
    return null;
  }

  const user = await repoFindUserById(payload.userId);
  if (!user || user.tokenVersion !== payload.tokenVersion) {
    return null;
  }

  return {
    user: toPublicUser(user),
    sessionId: activeSession.id,
  };
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const session = await getCurrentSession();
  return session?.user ?? null;
}
