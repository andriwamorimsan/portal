type MovieSearchResult = {
  id: number;
  title: string;
  release_date?: string;
};

type MovieImagesResult = {
  posters?: Array<{ file_path?: string }>;
  backdrops?: Array<{ file_path?: string; width?: number; height?: number }>;
  logos?: Array<{ file_path?: string; width?: number; height?: number }>;
};

const imagePathPattern = /^\/[a-zA-Z0-9/_-]+\.(?:jpg|jpeg|png|webp)$/i;

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("query")?.trim();
  if (!query) return Response.json({ error: "Digite o título de um filme." }, { status: 400 });
  if (query.length > 120) return Response.json({ error: "O título é muito longo." }, { status: 400 });

  const token = process.env.TMDB_API_READ_ACCESS_TOKEN;
  if (!token) {
    return Response.json({ error: "TMDB_API_READ_ACCESS_TOKEN não está configurado no servidor." }, { status: 503 });
  }

  try {
    const searchUrl = new URL("https://api.themoviedb.org/3/search/movie");
    searchUrl.searchParams.set("query", query);
    searchUrl.searchParams.set("include_adult", "false");
    searchUrl.searchParams.set("language", "pt-BR");

    const searchResponse = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
      cache: "no-store",
    });
    if (!searchResponse.ok) {
      return Response.json({ error: "Não consegui buscar filmes no TMDB." }, { status: 502 });
    }

    const searchResult = await searchResponse.json() as { results?: MovieSearchResult[] };
    const matches = (searchResult.results ?? [])
      .filter((movie) => Number.isInteger(movie.id) && movie.title)
      .slice(0, 5);

    const movies = await Promise.all(matches.map(async (movie) => {
      const imagesUrl = new URL(`https://api.themoviedb.org/3/movie/${movie.id}/images`);
      const response = await fetch(imagesUrl, {
        headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Não consegui carregar imagens do TMDB.");

      const images = await response.json() as MovieImagesResult;
      return {
        id: movie.id,
        title: movie.title,
        year: movie.release_date?.slice(0, 4) ?? "",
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

    return Response.json({ movies });
  } catch {
    return Response.json({ error: "Não consegui carregar as imagens do TMDB. Tente novamente." }, { status: 502 });
  }
}
