import { defineHandler } from "void";
import { z } from "zod";
import { generateAdvice } from "../../src/gemini";

export const POST = defineHandler.withValidator({
  body: z.object({ incident: z.string().trim().min(1).max(2000) }),
})(async (c, { body }) => {
  c.header("Cache-Control", "no-store");
  const origin = c.req.header("Origin");
  if (origin && origin !== new URL(c.req.url).origin) {
    return c.json({ error: "このサイトから送信してください。" }, 403);
  }
  const result = await generateAdvice(body.incident);
  if ("error" in result) {
    return c.json({ error: result.error }, result.status);
  }
  return c.json(result);
});
