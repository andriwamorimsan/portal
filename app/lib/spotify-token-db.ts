import { visitorDb } from "@/app/lib/visitor-db";

async function ensureSpotifyTokenTable() {
  const sql = visitorDb();
  await sql`CREATE TABLE IF NOT EXISTS spotify_owner_tokens (
    id SMALLINT PRIMARY KEY CHECK (id = 1),
    spotify_user_id TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  return sql;
}

export async function saveSpotifyRefreshToken(spotifyUserId: string, refreshToken: string) {
  const sql = await ensureSpotifyTokenTable();
  await sql`INSERT INTO spotify_owner_tokens (id, spotify_user_id, refresh_token, updated_at)
    VALUES (1, ${spotifyUserId}, ${refreshToken}, NOW())
    ON CONFLICT (id) DO UPDATE SET
      spotify_user_id = EXCLUDED.spotify_user_id,
      refresh_token = EXCLUDED.refresh_token,
      updated_at = NOW()`;
}

export async function getSpotifyRefreshToken() {
  const sql = await ensureSpotifyTokenTable();
  const rows = await sql`SELECT spotify_user_id, refresh_token
    FROM spotify_owner_tokens WHERE id = 1 LIMIT 1`;
  const row = rows[0];

  if (!row) return null;
  return {
    spotifyUserId: String(row.spotify_user_id),
    refreshToken: String(row.refresh_token),
  };
}
