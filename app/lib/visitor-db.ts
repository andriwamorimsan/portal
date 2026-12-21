import { neon } from "@neondatabase/serverless";

export function visitorDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL não configurada");
  return neon(connectionString);
}

export async function ensureVisitorTable() {
  const sql = visitorDb();
  await sql`CREATE TABLE IF NOT EXISTS site_visits (
    id BIGSERIAL PRIMARY KEY,
    visitor_id TEXT NOT NULL,
    visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS site_visits_visited_at_idx ON site_visits (visited_at DESC)`;
  return sql;
}
