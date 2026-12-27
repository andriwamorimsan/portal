import { NextRequest, NextResponse } from "next/server";
import { getSpotifyConfig } from "@/app/lib/spotify-config";
import { saveSpotifyRefreshToken } from "@/app/lib/spotify-token-db";

function returnToSite(request: NextRequest, result: string) {
  return NextResponse.redirect(new URL(`/?spotify=${result}#spotify`, request.url));
}

export async function GET(request: NextRequest) {
  const config = getSpotifyConfig();
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const savedState = request.cookies.get("spotify_oauth_state")?.value;

  if (!config) return returnToSite(request, "not-configured");
  if (url.searchParams.has("error") || !code || !state || state !== savedState) {
    return returnToSite(request, "authorization-error");
  }

  try {
    const credentials = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
    const tokenResponse = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: config.redirectUri,
      }),
      cache: "no-store",
    });

    if (!tokenResponse.ok) return returnToSite(request, "authorization-error");
    const tokens = await tokenResponse.json() as {
      access_token?: string;
      refresh_token?: string;
    };
    if (!tokens.access_token || !tokens.refresh_token) {
      return returnToSite(request, "authorization-error");
    }

    const profileResponse = await fetch("https://api.spotify.com/v1/me", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
      cache: "no-store",
    });
    if (!profileResponse.ok) return returnToSite(request, "authorization-error");
    const profile = await profileResponse.json() as { id?: string };
    if (profile.id !== config.ownerId) return returnToSite(request, "wrong-account");

    await saveSpotifyRefreshToken(profile.id, tokens.refresh_token);
    const response = returnToSite(request, "connected");
    response.cookies.delete("spotify_oauth_state");
    return response;
  } catch (error) {
    console.error("Falha ao conectar Spotify:", error);
    return returnToSite(request, "connection-error");
  }
}
