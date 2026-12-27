import { defineHandler } from "void";
import { revokeSession } from "../../src/session";

export const POST = defineHandler(async (c) => {
  if (c.req.header("Origin") !== new URL(c.req.url).origin) {
    return c.text("Forbidden", 403);
  }
  c.header("Cache-Control", "no-store");
  await revokeSession(c);
  return c.redirect("/", 303);
});
