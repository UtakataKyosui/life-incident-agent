import { defineEnv, string } from "void/env";

export default defineEnv({
  GEMINI_API_KEY: string().optional(),
  GEMINI_MODEL: string().default("gemini-3.5-flash-lite"),
});
