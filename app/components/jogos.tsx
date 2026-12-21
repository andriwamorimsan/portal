type RecentGame = {
  appid: number;
  name: string;
  playtime_2weeks?: number;
  playtime_forever?: number;
  img_icon_url?: string;
};

async function getRecentGames(): Promise<RecentGame[]> {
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
      .sort((a: RecentGame, b: RecentGame) =>
        (b.playtime_2weeks ?? 0) - (a.playtime_2weeks ?? 0) ||
        (b.playtime_forever ?? 0) - (a.playtime_forever ?? 0)
      )
      .slice(0, 12);
  } catch {
    return [];
  }
}

export default async function JogosSection() {
  const games = await getRecentGames();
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
                <span>{game.playtime_2weeks ? `${(game.playtime_2weeks / 60).toFixed(1)} h nas últimas duas semanas` : `${((game.playtime_forever ?? 0) / 60).toFixed(1)} h no total`}</span>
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
