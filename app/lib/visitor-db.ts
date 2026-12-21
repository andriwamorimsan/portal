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
    visit_date DATE NOT NULL DEFAULT (NOW() AT TIME ZONE 'America/Manaus')::date,
    visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`ALTER TABLE site_visits ADD COLUMN IF NOT EXISTS visit_date DATE`;
  await sql`UPDATE site_visits SET visit_date = (visited_at AT TIME ZONE 'America/Manaus')::date WHERE visit_date IS NULL`;
  await sql`ALTER TABLE site_visits ALTER COLUMN visit_date SET NOT NULL`;
  await sql`DELETE FROM site_visits older
    USING site_visits newer
    WHERE older.visitor_id = newer.visitor_id
      AND older.visit_date = newer.visit_date
      AND older.id > newer.id`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS site_visits_visitor_day_idx ON site_visits (visitor_id, visit_date)`;
  await sql`CREATE INDEX IF NOT EXISTS site_visits_visited_at_idx ON site_visits (visited_at DESC)`;
  return sql;
}
