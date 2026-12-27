import { getCookie, setCookie } from "hono/cookie";
import { defineHandler } from "void";
import { and, db, eq, gt } from "void/db";
import { signInAttempts } from "@schema";
import { configuration, digest, exchangeCode } from "../../../src/chatgpt";
import { cookieOptions, createSession } from "../../../src/session";

export const GET = defineHandler(async (c) => {
  c.header("Cache-Control", "no-store");
  c.header("Referrer-Policy", "no-referrer");
  const failed = () => c.redirect("/?signin=failed", 303);
  const config = configuration(c.req.url);
  const { state, code, error } = c.req.query();
  if (!config || !state || !/^[\w-]{43}$/.test(state)) {
    return failed();
  }
  const cookie = "siwc_" + state;
  const browser = getCookie(c, cookie);
  if (!browser) {
    return failed();
  }
  setCookie(c, cookie, "", { ...cookieOptions(c), maxAge: 0 });

  // Consume the attempt atomically, even when the user declined consent.
  const [attempt] = await db
    .delete(signInAttempts)
    .where(
      and(
        eq(signInAttempts.state, state),
        eq(signInAttempts.browserHash, await digest(browser)),
        gt(signInAttempts.expiresAt, Date.now()),
      ),
    )
    .returning();
  if (!attempt || !code || error) {
    return failed();
  }
  try {
    const identity = await exchangeCode(config, code, attempt);
    await createSession(c, identity);
    return c.redirect("/", 303);
  } catch {
    return failed();
  }
});
