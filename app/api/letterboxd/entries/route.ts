type Entry = { id: string; title: string; link: string; date: string; rating?: string; poster?: string; review?: string };

function readTag(xml: string, name: string) {
  const match = xml.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i"));
  return match?.[1]?.trim() ?? "";
}

function cleanText(value: string) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
}

export async function GET(request: Request) {
  const rawUsername = new URL(request.url).searchParams.get("username")?.trim().replace(/^@/, "").toLowerCase() ?? "";
  if (!/^[a-zA-Z0-9_-]{1,30}$/.test(rawUsername)) {
    return Response.json({ error: "Informe um nome de perfil válido." }, { status: 400 });
  }

  try {
    const response = await fetch(`https://letterboxd.com/${encodeURIComponent(rawUsername)}/rss/`, { next: { revalidate: 3600 } });
    if (!response.ok) return Response.json({ error: "Não consegui carregar esse perfil do Letterboxd." }, { status: 502 });
    const xml = await response.text();
    const entries: Entry[] = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(([, item], index) => {
      const description = readTag(item, "description");
      return {
        id: cleanText(readTag(item, "guid")) || `${rawUsername}-${index}`,
        title: cleanText(readTag(item, "letterboxd:filmTitle") || readTag(item, "title")),
        link: cleanText(readTag(item, "link")),
        date: cleanText(readTag(item, "letterboxd:watchedDate") || readTag(item, "pubDate")),
        rating: cleanText(readTag(item, "letterboxd:memberRating")),
        poster: description.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1],
        review: cleanText(description),
      };
    }).filter((entry) => entry.title && entry.link.startsWith(`https://letterboxd.com/${rawUsername}/`));
    if (!entries.length) return Response.json({ error: "Esse perfil não retornou filmes no feed público." }, { status: 404 });
    return Response.json({ username: rawUsername, entries });
  } catch {
    return Response.json({ error: "Falha ao consultar o Letterboxd. Tente novamente." }, { status: 502 });
  }
}
