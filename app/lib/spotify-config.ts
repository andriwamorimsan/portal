export const SPOTIFY_SCOPES = [
  "playlist-read-private",
  "playlist-read-collaborative",
].join(" ");

export function getSpotifyConfig() {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI;
  const ownerId = process.env.SPOTIFY_OWNER_ID;

  if (!clientId || !clientSecret || !redirectUri || !ownerId) return null;

  return { clientId, clientSecret, redirectUri, ownerId };
}
