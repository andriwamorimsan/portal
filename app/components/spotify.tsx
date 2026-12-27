"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const featuredPlaylistIds = [
  "0OLRLCy48DjXnutuG4ZYfY",
  "5H2eVKJrMi7WLDoQDC4SCP",
  "09GZFzws0QFIdHlN4U3Tfl",
  "4BhVqq5Z5XGtPYTPbaMOGY",
];

type SpotifyPlaylist = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  spotifyUrl: string;
  isPublic: boolean | null;
  trackCount: number;
};

type LoadStatus = "loading" | "connected" | "disconnected" | "setup-required" | "error";

export default function SpotifySection() {
  const [playlists, setPlaylists] = useState<SpotifyPlaylist[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState(false);
  const hasLoaded = useRef(false);
  const playlistListRef = useRef<HTMLDivElement>(null);

  const loadPlaylists = useCallback(async () => {
    setRefreshing(true);
    setRefreshError(false);

    try {
      const response = await fetch("/api/spotify/playlists", { cache: "no-store" });
      if (response.status === 401) {
        setStatus("disconnected");
        return;
      }
      if (response.status === 503) {
        setStatus("setup-required");
        return;
      }
      if (!response.ok) throw new Error("spotify_request_failed");

      const data = await response.json() as { playlists: SpotifyPlaylist[] };
      setPlaylists(data.playlists);
      setSelectedId((current) => data.playlists.some((playlist) => playlist.id === current)
        ? current
        : data.playlists[0]?.id ?? null);
      setStatus("connected");
      hasLoaded.current = true;
    } catch {
      if (hasLoaded.current) setRefreshError(true);
      else setStatus("error");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let lastRefreshAt = Date.now();
    void loadPlaylists();

    const refreshWhenVisible = () => {
      const now = Date.now();
      if (document.visibilityState !== "visible" || now - lastRefreshAt < 1500) return;
      lastRefreshAt = now;
      void loadPlaylists();
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [loadPlaylists]);

  const selectedPlaylist = playlists.find((playlist) => playlist.id === selectedId) ?? null;
  const showFeaturedFallback = status !== "connected";

  return (
    <section className="content-section" id="spotify">
      <div className="section-heading">
        <span className="section-kicker">02 / som</span>
        <h2>minhas playlists</h2>
        <p>Trilhas sonoras.</p>
      </div>

      {status === "disconnected" && (
        <div className="spotify-connect-panel">
          <p>Conecte sua conta para carregar suas playlists atuais.</p>
          <a className="uiverse-button" href="/api/spotify/login"><span>Conectar Spotify</span></a>
        </div>
      )}
      {status === "setup-required" && (
        <p className="spotify-api-message">A conexão dinâmica precisa ser configurada no servidor. As playlists em destaque continuam disponíveis abaixo.</p>
      )}
      {status === "error" && (
        <p className="spotify-api-message">Não consegui atualizar suas playlists agora. As playlists em destaque continuam disponíveis abaixo.</p>
      )}

      {status === "connected" && playlists.length === 0 && (
        <div className="spotify-playlist-toolbar">
          <p>Não encontrei playlists nessa conta do Spotify.</p>
          <button className="spotify-refresh-button" type="button" onClick={() => void loadPlaylists()} disabled={refreshing}>
            {refreshing ? "Atualizando…" : "Atualizar playlists"}
          </button>
        </div>
      )}

      {status === "connected" && selectedPlaylist && (
        <div className="spotify-dynamic-library">
          <div className="spotify-playlist-toolbar">
            <p>{playlists.length} playlists da sua conta</p>
            <button className="spotify-refresh-button" type="button" onClick={() => void loadPlaylists()} disabled={refreshing}>
              {refreshing ? "Atualizando…" : "Atualizar playlists"}
            </button>
          </div>
          {refreshError && <p className="spotify-api-message">Não consegui atualizar agora. Tente de novo em instantes.</p>}
          <div className="spotify-playlist-carousel" role="group" aria-label="Carrossel das suas playlists do Spotify">
            <button
              className="spotify-carousel-arrow"
              type="button"
              aria-label="Ver playlists anteriores"
              onClick={() => playlistListRef.current?.scrollBy({ left: -300, behavior: "smooth" })}
            >
              ‹
            </button>
            <div className="spotify-playlist-list" ref={playlistListRef}>
              {playlists.map((playlist) => (
                <button
                  className={`spotify-playlist-choice${playlist.id === selectedId ? " spotify-playlist-choice--active" : ""}`}
                  key={playlist.id}
                  type="button"
                  aria-pressed={playlist.id === selectedId}
                  onClick={() => setSelectedId(playlist.id)}
                >
                  <span
                    className="spotify-playlist-cover"
                    aria-hidden="true"
                    style={playlist.imageUrl ? { backgroundImage: `url("${playlist.imageUrl}")` } : undefined}
                  />
                  <span className="spotify-playlist-choice__details">
                    <strong>{playlist.name}</strong>
                    <small>{playlist.trackCount} faixas</small>
                  </span>
                </button>
              ))}
            </div>
            <button
              className="spotify-carousel-arrow"
              type="button"
              aria-label="Ver próximas playlists"
              onClick={() => playlistListRef.current?.scrollBy({ left: 300, behavior: "smooth" })}
            >
              ›
            </button>
          </div>
          <iframe
            className="spotify-playlist-embed spotify-dynamic-player"
            title={`Playlist ${selectedPlaylist.name} do Spotify`}
            src={`https://open.spotify.com/embed/playlist/${selectedPlaylist.id}?utm_source=generator&theme=0`}
            width="100%"
            height="352"
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          />
        </div>
      )}

      {showFeaturedFallback && (
        <div className="spotify-playlists" aria-label="Playlists em destaque do Spotify">
          {featuredPlaylistIds.map((playlist, index) => (
            <iframe
              key={playlist}
              className="spotify-playlist-embed"
              title={`Playlist em destaque ${index + 1} do Spotify`}
              src={`https://open.spotify.com/embed/playlist/${playlist}?utm_source=generator&theme=0`}
              width="100%"
              height="352"
              loading="lazy"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            />
          ))}
        </div>
      )}
      <a className="spotify-profile-link" href="https://open.spotify.com/user/andriwamor" target="_blank" rel="noreferrer">ver todas no Spotify ↗</a>
    </section>
  );
}
