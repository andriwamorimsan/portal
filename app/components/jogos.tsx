const games = ["jogos favoritos", "últimos jogados", "para jogar depois"];

export default function JogosSection() {
  return (
    <section className="content-section" id="jogos">
      <div className="section-heading">
        <span className="section-kicker">03 / play</span>
        <h2>jogos</h2>
        <p>Um cantinho para as histórias que eu escolho jogar.</p>
      </div>

      <div className="games-grid">
        {games.map((game, index) => (
          <article className="game-card" key={game}>
            <span className="game-number">0{index + 1}</span>
            <div className="game-symbol" aria-hidden="true">
              {index === 0 ? "✦" : index === 1 ? "◒" : "＋"}
            </div>
            <h3>{game}</h3>
            <span className="card-status">em breve</span>
          </article>
        ))}
      </div>
    </section>
  );
}
