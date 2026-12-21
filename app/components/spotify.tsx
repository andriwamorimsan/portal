export default function SpotifySection() {
  return (
    <section className="content-section" id="spotify">
      <div className="section-heading">
        <span className="section-kicker">02 / som</span>
        <h2>playlist spotify</h2>
        <p>Uma trilha sonora para cada fase da visita.</p>
      </div>

      <div className="content-panel content-panel--spotify" aria-label="Playlist Spotify">
        <div className="spotify-placeholder">
          <span className="spotify-mark">●</span>
          <div>
            <strong>playlist spotify</strong>
            <span>o player entra aqui</span>
          </div>
        </div>
      </div>
    </section>
  );
}
