export type SteamGame = {
  appid: number;
  name: string;
  playtime_2weeks?: number;
  playtime_forever?: number;
  img_icon_url?: string;
};

export type GameAchievements = {
  unlocked: number;
  total: number;
};

export type SteamGameWithAchievements = SteamGame & {
  achievements: GameAchievements | null;
};

export const STEAM_GAMES_PAGE_SIZE = 12;

const hiddenGameNames = new Set([
  "Action Taimanin",
  "Booty Farm [18+]",
  "League of Maidens®",
  "Prince of Suburbia - Part 1",
  "SEX Apocalypse 3D",
].map(normalizeGameName));

function normalizeGameName(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[®™]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("pt-BR");
}

async function getOwnedGames(): Promise<SteamGame[]> {
  const apiKey = process.env.STEAM_WEB_API_KEY;
  if (!apiKey) return [];

  try {
    const params = new URLSearchParams({
      key: apiKey,
      steamid: "76561198973571364",
      include_appinfo: "1",
      include_played_free_games: "1",
      format: "json",
    });
    const response = await fetch(`https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?${params}`, {
      next: { revalidate: 3600 },
    });
    if (!response.ok) return [];

    const data = await response.json();
    return (data.response?.games ?? [])
      .filter((game: SteamGame) => {
        const normalizedName = normalizeGameName(game.name);
        return !hiddenGameNames.has(normalizedName) && !normalizedName.includes("booty farm");
      })
      .sort((a: SteamGame, b: SteamGame) =>
        (b.playtime_forever ?? 0) - (a.playtime_forever ?? 0) ||
        (b.playtime_2weeks ?? 0) - (a.playtime_2weeks ?? 0)
      );
  } catch {
    return [];
  }
}

async function getGameAchievements(appid: number): Promise<GameAchievements | null> {
  const apiKey = process.env.STEAM_WEB_API_KEY;
  if (!apiKey) return null;

  const commonParams = {
    key: apiKey,
    appid: String(appid),
  };
  const schemaParams = new URLSearchParams(commonParams);
  const playerParams = new URLSearchParams({
    ...commonParams,
    steamid: "76561198973571364",
    l: "portuguese",
  });

  try {
    const [schemaResponse, playerResponse] = await Promise.all([
      fetch(`https://api.steampowered.com/ISteamUserStats/GetSchemaForGame/v2/?${schemaParams}`, {
        next: { revalidate: 3600 },
      }),
      fetch(`https://api.steampowered.com/ISteamUserStats/GetPlayerAchievements/v1/?${playerParams}`, {
        next: { revalidate: 3600 },
      }),
    ]);

    if (!schemaResponse.ok || !playerResponse.ok) return null;

    const [schemaData, playerData] = await Promise.all([
      schemaResponse.json(),
      playerResponse.json(),
    ]);
    const allAchievements = schemaData.game?.availableGameStats?.achievements;
    const playerAchievements = playerData.playerstats?.achievements;

    if (!Array.isArray(allAchievements) || !Array.isArray(playerAchievements)) return null;

    return {
      unlocked: playerAchievements.filter((achievement: { achieved?: number }) => achievement.achieved === 1).length,
      total: allAchievements.length,
    };
  } catch {
    return null;
  }
}

export async function getSteamGamesPage(offset: number) {
  const allGames = await getOwnedGames();
  const page = allGames.slice(offset, offset + STEAM_GAMES_PAGE_SIZE);
  const games: SteamGameWithAchievements[] = await Promise.all(
    page.map(async (game) => ({
      ...game,
      achievements: await getGameAchievements(game.appid),
    }))
  );

  return {
    games,
    hasMore: offset + page.length < allGames.length,
    nextOffset: offset + page.length,
  };
}
