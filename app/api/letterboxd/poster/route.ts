const allowedHosts = new Set(["a.ltrbxd.com", "letterboxd.com", "www.letterboxd.com"]);

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("url");
  if (!raw) return new Response("Missing poster URL", { status: 400 });
  let target: URL;
  try { target = new URL(raw); } catch { return new Response("Invalid poster URL", { status: 400 }); }
  if (target.protocol !== "https:" || !allowedHosts.has(target.hostname) || !target.pathname.startsWith("/resized/")) {
    return new Response("Poster URL not allowed", { status: 403 });
  }
  try {
    const response = await fetch(target, { next: { revalidate: 86400 } });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !type.startsWith("image/")) return new Response("Poster unavailable", { status: 502 });
    return new Response(response.body, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400, s-maxage=86400" } });
  } catch {
    return new Response("Poster unavailable", { status: 502 });
  }
}
