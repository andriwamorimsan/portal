import { connection, NextResponse } from "next/server";
import { getSpotifyConfig } from "@/app/lib/spotify-config";
import { getSpotifyRefreshToken, saveSpotifyRefreshToken } from "@/app/lib/spotify-token-db";

type SpotifyPlaylistResponse = {
  next: string | null;
  items: Array<{
    id: string;
    name: string;
    description: string | null;
    images: Array<{ url: string }>;
    external_urls: { spotify: string };
    public: boolean | null;
    items?: { total?: number };
    tracks?: { total?: number };
  }>;
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET() {
  await connection();

  const config = getSpotifyConfig();
  if (!config) return jsonError("spotify_not_configured", 503);

  try {
    const stored = await getSpotifyRefreshToken();
    if (!stored || stored.spotifyUserId !== config.ownerId) {
      return jsonError("spotify_connection_required", 401);
    }

    const credentials = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
    const tokenResponse = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: stored.refreshToken,
      }),
      cache: "no-store",
    });
    if (!tokenResponse.ok) return jsonError("spotify_reconnect_required", 401);

    const tokens = await tokenResponse.json() as {
      access_token?: string;
      refresh_token?: string;
    };
    if (!tokens.access_token) return jsonError("spotify_token_unavailable", 502);
    if (tokens.refresh_token) {
      await saveSpotifyRefreshToken(stored.spotifyUserId, tokens.refresh_token);
    }

    const playlists: Array<{
      id: string;
      name: string;
      description: string | null;
      imageUrl: string | null;
      spotifyUrl: string;
      isPublic: boolean | null;
      trackCount: number;
    }> = [];
    let nextUrl: string | null = "https://api.spotify.com/v1/me/playlists?limit=50";

    while (nextUrl) {
      const playlistsResponse = await fetch(nextUrl, {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
        cache: "no-store",
      });
      if (!playlistsResponse.ok) return jsonError("spotify_playlists_unavailable", playlistsResponse.status);

      const page = await playlistsResponse.json() as SpotifyPlaylistResponse;
      playlists.push(...page.items.map((playlist) => ({
        id: playlist.id,
        name: playlist.name,
        description: playlist.description,
        imageUrl: playlist.images[0]?.url ?? null,
        spotifyUrl: playlist.external_urls.spotify,
        isPublic: playlist.public,
        trackCount: playlist.items?.total ?? playlist.tracks?.total ?? 0,
      })));
      nextUrl = page.next;
    }

    return NextResponse.json({ playlists }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Falha ao buscar playlists do Spotify:", error);
    return jsonError("spotify_playlists_unavailable", 503);
  }
}
