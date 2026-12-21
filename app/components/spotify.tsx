const playlists = [
  "0OLRLCy48DjXnutuG4ZYfY",
  "5H2eVKJrMi7WLDoQDC4SCP",
  "09GZFzws0QFIdHlN4U3Tfl",
  "4BhVqq5Z5XGtPYTPbaMOGY",
];

export default function SpotifySection() {
  return (
    <section className="content-section" id="spotify">
      <div className="section-heading">
        <span className="section-kicker">02 / som</span>
        <h2>minhas playlists</h2>
        <p>Uma trilha sonora para cada fase da visita.</p>
      </div>

      <div className="spotify-playlists" aria-label="Playlists públicas do Spotify">
        {playlists.map((playlist, index) => (
          <iframe
            key={playlist}
            className="spotify-playlist-embed"
            title={`Playlist ${index + 1} do Spotify`}
            src={`https://open.spotify.com/embed/playlist/${playlist}?utm_source=generator&theme=0`}
            width="100%"
            height="352"
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          />
        ))}
      </div>
      <a className="spotify-profile-link" href="https://open.spotify.com/user/andriwamor" target="_blank" rel="noreferrer">ver todas no Spotify ↗</a>
    </section>
  );
}
