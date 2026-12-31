const allowedImagePath = /^\/t\/p\/(?:w185|w342|w500|w780|original)\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i;

export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path");
  if (!path || !allowedImagePath.test(path)) {
    return new Response("Invalid TMDB image path", { status: 400 });
  }

  try {
    const response = await fetch(`https://image.tmdb.org${path}`, { cache: "force-cache" });
    const contentType = response.headers.get("content-type") ?? "";
    if (!response.ok || !contentType.startsWith("image/")) {
      return new Response("TMDB image unavailable", { status: 502 });
    }
    return new Response(response.body, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=86400",
      },
    });
  } catch {
    return new Response("TMDB image unavailable", { status: 502 });
  }
}
