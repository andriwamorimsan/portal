type GoogleFont = {
  family?: string;
  category?: string;
};

export async function GET() {
  const apiKey = process.env.GOOGLE_FONTS_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "GOOGLE_FONTS_API_KEY não está configurada no servidor." }, { status: 503 });
  }

  try {
    const url = new URL("https://www.googleapis.com/webfonts/v1/webfonts");
    url.searchParams.set("key", apiKey);
    url.searchParams.set("sort", "popularity");

    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      return Response.json({ error: "Não consegui carregar as fontes do Google Fonts." }, { status: 502 });
    }

    const result = await response.json() as { items?: GoogleFont[] };
    const fonts = (result.items ?? [])
      .filter((font): font is GoogleFont & { family: string } => Boolean(font.family))
      .map(({ family, category }) => ({ family, category: category ?? "" }));

    return Response.json({ fonts });
  } catch {
    return Response.json({ error: "Não consegui carregar as fontes do Google Fonts. Tente novamente." }, { status: 502 });
  }
}
