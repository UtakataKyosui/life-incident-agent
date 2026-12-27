import { Jwt } from "hono/utils/jwt";
import { z } from "zod";
import { env } from "void/env";

export const issuer = "https://auth.openai.com";
export const callbackPath = "/auth/openai/callback";

export function configuration(requestUrl: string) {
  const clientId = env.OPENAI_CLIENT_ID;
  const redirectUri = env.OPENAI_REDIRECT_URI;
  if (!clientId || !redirectUri) {
    return null;
  }
  const origin = new URL(requestUrl).origin;
  if (redirectUri !== origin + callbackPath) {
    return null;
  }
  if (!origin.startsWith("https://") && new URL(origin).hostname !== "127.0.0.1") {
    return null;
  }
  return { clientId, redirectUri };
}

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export function randomToken() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function digest(value: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return base64url(new Uint8Array(hash));
}

const claims = z.object({
  sub: z.string().trim().min(1),
  aud: z.union([z.string(), z.array(z.string())]),
  azp: z.string().optional(),
  exp: z.number(),
  iat: z.number(),
  nonce: z.string(),
  email: z.email(),
  email_verified: z.literal(true),
});

export async function exchangeCode(
  config: NonNullable<ReturnType<typeof configuration>>,
  code: string,
  attempt: { verifier: string; nonce: string },
) {
  const { clientId, redirectUri } = config;
  const headers = new Headers({ "Content-Type": "application/x-www-form-urlencoded" });
  if (env.OPENAI_CLIENT_SECRET) {
    const credentials = new URLSearchParams({ [clientId]: env.OPENAI_CLIENT_SECRET });
    headers.set("Authorization", "Basic " + btoa(credentials.toString().replace("=", ":")));
  }
  const response = await fetch(issuer + "/api/accounts/oauth/token", {
    method: "POST",
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: clientId,
      redirect_uri: redirectUri,
      code,
      code_verifier: attempt.verifier,
    }),
  });
  if (!response.ok) {
    throw new Error("Token exchange failed");
  }
  const { id_token } = z.object({ id_token: z.string() }).parse(await response.json());
  const { header } = Jwt.decode(id_token);
  if (!header.kid?.trim() || "crit" in header) {
    throw new Error("Invalid ID token header");
  }
  const identity = claims.parse(
    await Jwt.verifyWithJwks(
      id_token,
      {
        jwks_uri: issuer + "/.well-known/jwks.json",
        allowedAlgorithms: ["RS256"],
        verification: { iss: issuer, aud: clientId },
      },
      { redirect: "manual", signal: AbortSignal.timeout(10_000) },
    ),
  );
  if (
    identity.nonce !== attempt.nonce ||
    (identity.azp !== undefined && identity.azp !== clientId) ||
    (Array.isArray(identity.aud) && identity.aud.length > 1 && identity.azp !== clientId)
  ) {
    throw new Error("Invalid ID token claims");
  }
  return { issuer, clientId, subject: identity.sub, email: identity.email };
}
