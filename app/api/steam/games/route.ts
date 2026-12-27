import { getSteamGamesPage } from "@/app/lib/steam-games";

export async function GET(request: Request) {
  if (!process.env.STEAM_WEB_API_KEY) {
    return Response.json({ error: "Steam API key is not configured." }, { status: 503 });
  }

  const offsetParam = new URL(request.url).searchParams.get("offset") ?? "12";
  const offset = Number(offsetParam);
  if (!Number.isSafeInteger(offset) || offset < 0) {
    return Response.json({ error: "Invalid game offset." }, { status: 400 });
  }

  const page = await getSteamGamesPage(offset);
  return Response.json(page);
}
