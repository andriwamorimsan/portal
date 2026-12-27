type SteamGame = {
  appid: number;
  name: string;
  playtime_2weeks?: number;
  playtime_forever?: number;
  img_icon_url?: string;
};

type GameAchievements = {
  unlocked: number;
  total: number;
};

type SteamGameWithAchievements = SteamGame & {
  achievements: GameAchievements | null;
};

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
      .sort((a: SteamGame, b: SteamGame) =>
        (b.playtime_forever ?? 0) - (a.playtime_forever ?? 0) ||
        (b.playtime_2weeks ?? 0) - (a.playtime_2weeks ?? 0)
      )
      .slice(0, 12);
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

export default async function JogosSection() {
  const ownedGames = await getOwnedGames();
  const games: SteamGameWithAchievements[] = await Promise.all(
    ownedGames.map(async (game) => ({
      ...game,
      achievements: await getGameAchievements(game.appid),
    }))
  );
  const hasApiKey = Boolean(process.env.STEAM_WEB_API_KEY);

  return (
    <section className="content-section" id="jogos">
      <div className="section-heading">
        <span className="section-kicker">03 / play</span>
        <h2>minha biblioteca Steam</h2>
        <p>Jogos da minha biblioteca, com os mais jogados em destaque.</p>
      </div>

      {games.length ? (
        <div className="steam-games-grid">
          {games.map((game) => (
            <a className="steam-game-card" href={`https://store.steampowered.com/app/${game.appid}/`} key={game.appid} target="_blank" rel="noreferrer">
              <img src={`https://cdn.cloudflare.steamstatic.com/steam/apps/${game.appid}/header.jpg`} alt={`Capa de ${game.name}`} loading="lazy" />
              <span className="steam-game-card__info">
                <strong>{game.name}</strong>
                <span className="steam-game-card__stats">
                  <span>{((game.playtime_forever ?? 0) / 60).toFixed(1)} h no total</span>
                  {(game.playtime_2weeks ?? 0) > 0 && (
                    <span>{((game.playtime_2weeks ?? 0) / 60).toFixed(1)} h nas últimas 2 semanas</span>
                  )}
                  {game.achievements && game.achievements.total > 0 && (
                    <span>{game.achievements.unlocked}/{game.achievements.total} conquistas</span>
                  )}
                </span>
              </span>
            </a>
          ))}
        </div>
      ) : (
        <div className="steam-games-empty">
          <p>{hasApiKey ? "Não foi possível carregar os jogos recentes agora." : "Adicione a chave da Steam em STEAM_WEB_API_KEY para mostrar os jogos recentes."}</p>
          <a href="https://steamcommunity.com/profiles/76561198973571364/" target="_blank" rel="noreferrer">ver perfil Steam ↗</a>
        </div>
      )}

    </section>
  );
}
