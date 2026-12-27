import SteamGamesList from "@/app/components/steam-games-list";
import { getSteamGamesPage } from "@/app/lib/steam-games";

export default async function JogosSection() {
  const { games, hasMore, nextOffset } = await getSteamGamesPage(0);
  const hasApiKey = Boolean(process.env.STEAM_WEB_API_KEY);

  return (
    <section className="content-section" id="jogos">
      <div className="section-heading">
        <span className="section-kicker">03 / play</span>
        <h2>minha biblioteca Steam</h2>
        <p>Jogos da minha biblioteca, com os mais jogados em destaque.</p>
      </div>

      {games.length ? (
        <SteamGamesList initialGames={games} initialHasMore={hasMore} initialNextOffset={nextOffset} />
      ) : (
        <div className="steam-games-empty">
          <p>{hasApiKey ? "Não foi possível carregar os jogos recentes agora." : "Adicione a chave da Steam em STEAM_WEB_API_KEY para mostrar os jogos recentes."}</p>
          <a href="https://steamcommunity.com/profiles/76561198973571364/" target="_blank" rel="noreferrer">ver perfil Steam ↗</a>
        </div>
      )}

    </section>
  );
}
