import { defineHandler } from "void";
import type { InferProps } from "void";
import { db, desc } from "void/db";
import { messages } from "@schema";
import { createInsertSchema } from "void/drizzle-zod";
import { HTTPException } from "hono/http-exception";
import { configuration } from "../src/chatgpt";
import { getSession } from "../src/session";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const user = await getSession(c);
  const rows = await db.select().from(messages).orderBy(desc(messages.id));
  return {
    messages: rows,
    user,
    signInEnabled: !!configuration(c.req.url),
    signInFailed: c.req.query("signin") === "failed",
  };
});
export const action = defineHandler.withValidator({
  body: createInsertSchema(messages, { text: (schema) => schema.trim().min(1).max(1000) }).pick({
    text: true,
  }),
})(async (c, { body }) => {
  if (!(await getSession(c))) {
    throw new HTTPException(401);
  }
  await db.insert(messages).values(body);
});
