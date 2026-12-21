import { cookies } from "next/headers";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { ensureVisitorTable } from "@/app/lib/visitor-db";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const requestHeaders = await headers();
    const ip = requestHeaders.get("x-real-ip")?.trim();
    const hashSecret = process.env.VISITOR_IP_HASH_SECRET;
    if (!hashSecret) throw new Error("VISITOR_IP_HASH_SECRET não configurada");
    const visitorId = ip
      ? createHmac("sha256", hashSecret).update(ip).digest("hex")
      : cookieStore.get("ponte_visitor")?.value ?? crypto.randomUUID();

    if (!ip && !cookieStore.has("ponte_visitor")) {
      cookieStore.set("ponte_visitor", visitorId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }

    const sql = await ensureVisitorTable();
    await sql`INSERT INTO site_visits (visitor_id, visit_date)
      VALUES (${visitorId}, (NOW() AT TIME ZONE 'America/Manaus')::date)
      ON CONFLICT (visitor_id, visit_date) DO NOTHING`;
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Falha ao registrar visita:", error);
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function GET(request: Request) {
  const adminPassword = process.env.VISITOR_ADMIN_PASSWORD;
  if (!adminPassword || request.headers.get("x-admin-password") !== adminPassword) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const sql = await ensureVisitorTable();
    const [summary] = await sql`SELECT COUNT(*)::int AS total, COUNT(DISTINCT visitor_id)::int AS visitors FROM site_visits`;
    const recent = await sql`SELECT visitor_id AS "visitorId", visited_at AS "visitedAt" FROM site_visits ORDER BY visited_at DESC LIMIT 200`;
    return Response.json({ summary, visits: recent }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Falha ao consultar visitas:", error);
    return Response.json({ error: "Não foi possível consultar as visitas" }, { status: 503 });
  }
}
