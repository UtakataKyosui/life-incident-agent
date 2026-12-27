import { sql } from "void/db";
import { integer, sqliteTable, text } from "void/schema-d1";

export const messages = sqliteTable("messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

export const signInAttempts = sqliteTable("sign_in_attempts", {
  state: text("state").primaryKey(),
  browserHash: text("browser_hash").notNull(),
  verifier: text("verifier").notNull(),
  nonce: text("nonce").notNull(),
  expiresAt: integer("expires_at").notNull(),
});

export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  issuer: text("issuer").notNull(),
  clientId: text("client_id").notNull(),
  subject: text("subject").notNull(),
  email: text("email").notNull(),
  expiresAt: integer("expires_at").notNull(),
});
