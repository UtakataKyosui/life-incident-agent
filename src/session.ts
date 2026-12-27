import { getCookie, setCookie } from "hono/cookie";
import type { CloudContext } from "void";
import { and, db, eq, gt, lte } from "void/db";
import { sessions } from "@schema";
import { digest, randomToken } from "./chatgpt";

const lifetime = 7 * 24 * 60 * 60;

export function cookieOptions(c: CloudContext) {
  return {
    path: "/",
    httpOnly: true,
    sameSite: "Lax" as const,
    secure: new URL(c.req.url).protocol === "https:",
  };
}

function sessionCookie(c: CloudContext) {
  return cookieOptions(c).secure ? "__Host-session" : "session";
}

export async function getSession(c: CloudContext) {
  c.header("Cache-Control", "private, no-store");
  const token = getCookie(c, sessionCookie(c));
  if (!token) {
    return null;
  }
  const [user] = await db
    .select({ email: sessions.email })
    .from(sessions)
    .where(and(eq(sessions.tokenHash, await digest(token)), gt(sessions.expiresAt, Date.now())));
  return user ?? null;
}

async function deleteSession(c: CloudContext) {
  const token = getCookie(c, sessionCookie(c));
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, await digest(token)));
  }
}

export async function revokeSession(c: CloudContext) {
  await deleteSession(c);
  setCookie(c, sessionCookie(c), "", { ...cookieOptions(c), maxAge: 0 });
}

export async function createSession(
  c: CloudContext,
  identity: {
    issuer: string;
    clientId: string;
    subject: string;
    email: string;
  },
) {
  await db.delete(sessions).where(lte(sessions.expiresAt, Date.now()));
  await deleteSession(c);
  const token = randomToken();
  await db.insert(sessions).values({
    ...identity,
    tokenHash: await digest(token),
    expiresAt: Date.now() + lifetime * 1000,
  });
  setCookie(c, sessionCookie(c), token, { ...cookieOptions(c), maxAge: lifetime });
}
