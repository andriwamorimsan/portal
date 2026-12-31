type MediaSearchResult = {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  poster_path?: string;
};

type MediaImagesResult = {
  posters?: Array<{ file_path?: string }>;
  backdrops?: Array<{ file_path?: string; width?: number; height?: number }>;
  logos?: Array<{ file_path?: string; width?: number; height?: number }>;
};

const imagePathPattern = /^\/[a-zA-Z0-9/_-]+\.(?:jpg|jpeg|png|webp)$/i;

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("query")?.trim();
  if (!query) return Response.json({ error: "Digite o título de um filme ou série." }, { status: 400 });
  if (query.length > 120) return Response.json({ error: "O título é muito longo." }, { status: 400 });

  const token = process.env.TMDB_API_READ_ACCESS_TOKEN;
  if (!token) {
    return Response.json({ error: "TMDB_API_READ_ACCESS_TOKEN não está configurado no servidor." }, { status: 503 });
  }

  try {
    const searchUrl = new URL("https://api.themoviedb.org/3/search/multi");
    searchUrl.searchParams.set("query", query);
    searchUrl.searchParams.set("include_adult", "false");
    searchUrl.searchParams.set("language", "pt-BR");

    const searchResponse = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
      cache: "no-store",
    });
    if (!searchResponse.ok) {
      return Response.json({ error: "Não consegui buscar filmes e séries no TMDB." }, { status: 502 });
    }

    const searchResult = await searchResponse.json() as { results?: MediaSearchResult[] };
    const matches = (searchResult.results ?? [])
      .filter((media): media is MediaSearchResult & { media_type: "movie" | "tv" } => Number.isInteger(media.id)
        && (media.media_type === "movie" || media.media_type === "tv")
        && Boolean(media.title || media.name))
      .slice(0, 5);

    const media = await Promise.all(matches.map(async (item) => {
      const mediaType = item.media_type;
      const title = item.title || item.name || "";
      const imagesUrl = new URL(`https://api.themoviedb.org/3/${mediaType}/${item.id}/images`);
      const response = await fetch(imagesUrl, {
        headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Não consegui carregar imagens do TMDB.");

      const images = await response.json() as MediaImagesResult;
      return {
        id: item.id,
        mediaType,
        title,
        year: (item.release_date || item.first_air_date)?.slice(0, 4) ?? "",
        posterPath: item.poster_path && imagePathPattern.test(item.poster_path) ? item.poster_path : undefined,
        posters: (images.posters ?? []).map((image) => image.file_path).filter((path): path is string => Boolean(path && imagePathPattern.test(path))).slice(0, 30),
        backdrops: (images.backdrops ?? [])
          .filter((image): image is { file_path: string; width?: number; height?: number } => Boolean(image.file_path && imagePathPattern.test(image.file_path)))
          .sort((a, b) => (b.width ?? 0) * (b.height ?? 0) - (a.width ?? 0) * (a.height ?? 0))
          .map((image) => ({ path: image.file_path, width: image.width ?? 0, height: image.height ?? 0 })),
        logos: (images.logos ?? [])
          .filter((image): image is { file_path: string; width?: number; height?: number } => Boolean(image.file_path && imagePathPattern.test(image.file_path)))
          .sort((a, b) => (b.width ?? 0) * (b.height ?? 0) - (a.width ?? 0) * (a.height ?? 0))
          .map((image) => ({ path: image.file_path, width: image.width ?? 0, height: image.height ?? 0 })),
      };
    }));

    return Response.json({ media });
  } catch {
    return Response.json({ error: "Não consegui carregar os dados do TMDB. Tente novamente." }, { status: 502 });
  }
}
