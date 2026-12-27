import { defineHandler } from "void";
import { getSession } from "../../src/session";

export const GET = defineHandler(async (c) => {
  return { user: await getSession(c) };
});
