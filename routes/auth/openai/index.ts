import { setCookie } from "hono/cookie";
import { defineHandler } from "void";
import { db, lte } from "void/db";
import { signInAttempts } from "@schema";
import { configuration, digest, issuer, randomToken } from "../../../src/chatgpt";
import { cookieOptions } from "../../../src/session";

export const GET = defineHandler(async (c) => {
  c.header("Cache-Control", "no-store");
  const config = configuration(c.req.url);
  if (!config) {
    return c.text("ChatGPT sign-in is unavailable.", 503);
  }

  const state = randomToken();
  const verifier = randomToken();
  const nonce = randomToken();
  const browser = randomToken();
  const maxAge = 600;
  await db.delete(signInAttempts).where(lte(signInAttempts.expiresAt, Date.now()));
  await db.insert(signInAttempts).values({
    state,
    verifier,
    nonce,
    browserHash: await digest(browser),
    expiresAt: Date.now() + maxAge * 1000,
  });
  setCookie(c, "siwc_" + state, browser, { ...cookieOptions(c), maxAge });
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid profile email",
    state,
    nonce,
    code_challenge: await digest(verifier),
    code_challenge_method: "S256",
  });
  return c.redirect(new URL(issuer + "/api/accounts/authorize?" + params));
});
