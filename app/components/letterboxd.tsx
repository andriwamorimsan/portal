type LetterboxdEntry = {
  id: string;
  title: string;
  link: string;
  date: string;
  rating?: string;
  poster?: string;
  review?: string;
};

function readTag(xml: string, tag: string) {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match?.[1]?.trim() ?? "";
}

function cleanText(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

async function getRecentEntries(): Promise<LetterboxdEntry[]> {
  try {
    const response = await fetch("https://letterboxd.com/andriwamorimsan/rss/", {
      next: { revalidate: 3600 },
    });
    if (!response.ok) return [];

    const xml = await response.text();
    return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)]
      .slice(0, 12)
      .map(([, item], index) => {
        const description = readTag(item, "description");
        const poster = description.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
        return {
          id: cleanText(readTag(item, "guid")) || `${index}`,
          title: cleanText(readTag(item, "letterboxd:filmTitle") || readTag(item, "title")),
          link: cleanText(readTag(item, "link")),
          date: cleanText(readTag(item, "letterboxd:watchedDate") || readTag(item, "pubDate")),
          rating: cleanText(readTag(item, "letterboxd:memberRating")),
          poster,
          review: cleanText(description),
        };
      })
      .filter((entry) => entry.title && entry.review && entry.link.startsWith("https://letterboxd.com/"));
  } catch {
    return [];
  }
}

export default async function LetterboxdSection() {
  const entries = await getRecentEntries();

  return (
    <section className="content-section" id="letterboxd">
      <div className="section-heading">
        <span className="section-kicker">01 / filmes</span>
        <h2>meu letterboxd</h2>
        <p>Filmes que assisti recentemente.</p>
      </div>

      <a className="letterboxd-studio-link" href="/letterboxd/criar">
        <span>✦</span>
        <strong>montar story de review</strong>
        <small>crie uma arte vertical 9:16 para compartilhar</small>
        <b>abrir editor ↗</b>
      </a>

      <div className="content-panel content-panel--letterboxd" aria-label="Atividades recentes no Letterboxd">
        <div className="letterboxd-feed">
          {entries.length ? entries.map((entry) => (
            <a className="letterboxd-entry" href={entry.link} key={entry.id} target="_blank" rel="noreferrer">
              {entry.poster ? <img className="letterboxd-entry__poster" src={entry.poster} alt={`Pôster de ${entry.title}`} /> : <span className="letterboxd-entry__poster letterboxd-entry__poster--empty">filme</span>}
              <span className="letterboxd-entry__details">
                <strong>{entry.title}</strong>
                <span>{entry.date}</span>
                {entry.rating && <span className="letterboxd-entry__rating">{"★".repeat(Math.round(Number(entry.rating)))}</span>}
                {entry.review && <span className="letterboxd-entry__review">{entry.review}</span>}
              </span>
            </a>
          )) : <p className="letterboxd-feed__empty">Não foi possível carregar as atividades agora. Visite meu perfil no Letterboxd.</p>}
        </div>
        <a className="letterboxd-profile-link" href="https://letterboxd.com/andriwamorimsan/" target="_blank" rel="noreferrer">ver perfil completo ↗</a>
      </div>
    </section>
  );
}
