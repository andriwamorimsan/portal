import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getSpotifyConfig, SPOTIFY_SCOPES } from "@/app/lib/spotify-config";

export async function GET(request: Request) {
  const config = getSpotifyConfig();
  if (!config) {
    return NextResponse.redirect(new URL("/?spotify=not-configured#spotify", request.url));
  }

  const state = randomBytes(24).toString("hex");
  const authorizeUrl = new URL("https://accounts.spotify.com/authorize");
  authorizeUrl.searchParams.set("client_id", config.clientId);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("redirect_uri", config.redirectUri);
  authorizeUrl.searchParams.set("scope", SPOTIFY_SCOPES);
  authorizeUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set("spotify_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return response;
}
