import { defineEnv, string, url } from "void/env";

export default defineEnv({
  OPENAI_CLIENT_ID: string().optional(),
  OPENAI_CLIENT_SECRET: string().optional(),
  OPENAI_REDIRECT_URI: url().optional(),
});
