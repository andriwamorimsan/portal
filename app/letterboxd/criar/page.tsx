import Link from "next/link";
import LetterboxdStudio from "../../components/letterboxd-studio";

type Entry = { id: string; title: string; link: string; date: string; rating?: string; poster?: string; review?: string };

async function getEntries(): Promise<Entry[]> {
  try {
    const response = await fetch("https://letterboxd.com/andriwamorimsan/rss/", { next: { revalidate: 3600 } });
    if (!response.ok) return [];
    const xml = await response.text();
    const text = (value: string) => value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>/g, " ")
      .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
      .replace(/\s+/g, " ").trim();
    const tag = (item: string, name: string) => text(item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"))?.[1] ?? "");
    return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(([, item], index) => {
      const description = item.match(/<description(?:\s[^>]*)?>([\s\S]*?)<\/description>/i)?.[1] ?? "";
      return {
        id: tag(item, "guid") || String(index),
        title: tag(item, "letterboxd:filmTitle") || tag(item, "title"),
        link: tag(item, "link"),
        date: tag(item, "letterboxd:watchedDate") || tag(item, "pubDate"),
        rating: tag(item, "letterboxd:memberRating"),
        poster: description.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1],
        review: text(description),
      };
    }).filter((entry) => entry.title && entry.link.startsWith("https://letterboxd.com/"));
  } catch {
    return [];
  }
}

export default async function CreateLetterboxdStory() {
  const entries = await getEntries();
  const initialUsername = "andriwamorimsan";
  return <main className="standalone-page letterboxd-studio-page">
    <Link className="back-link" href="/letterboxd">← voltar para os reviews</Link>
    <LetterboxdStudio entries={entries} initialUsername={initialUsername} />
  </main>;
}
