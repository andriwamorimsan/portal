"use client";

import { useState } from "react";
import type { SteamGameWithAchievements } from "@/app/lib/steam-games";

type SteamGamesListProps = {
  initialGames: SteamGameWithAchievements[];
  initialHasMore: boolean;
  initialNextOffset: number;
};

export default function SteamGamesList({
  initialGames,
  initialHasMore,
  initialNextOffset,
}: SteamGamesListProps) {
  const [games, setGames] = useState(initialGames);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [nextOffset, setNextOffset] = useState(initialNextOffset);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  async function loadMoreGames() {
    if (isLoading || !hasMore) return;

    setIsLoading(true);
    setHasError(false);

    try {
      const response = await fetch(`/api/steam/games?offset=${nextOffset}`);
      if (!response.ok) throw new Error("Não foi possível carregar mais jogos.");

      const page: {
        games: SteamGameWithAchievements[];
        hasMore: boolean;
        nextOffset: number;
      } = await response.json();

      setGames((currentGames) => [...currentGames, ...page.games]);
      setHasMore(page.hasMore);
      setNextOffset(page.nextOffset);
    } catch {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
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
      {hasMore && (
        <div className="steam-games-load-more-wrap">
          <button className="steam-games-load-more" type="button" onClick={loadMoreGames} disabled={isLoading}>
            {isLoading ? "Carregando jogos..." : "Carregar mais jogos"}
          </button>
          {hasError && <p className="steam-games-load-more-error">Não foi possível carregar agora. Tente novamente.</p>}
        </div>
      )}
    </>
  );
}
