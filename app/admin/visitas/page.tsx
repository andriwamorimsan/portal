"use client";

import { FormEvent, useState } from "react";

type Visit = { visitorId: string; visitedAt: string };

export default function VisitsAdminPage() {
  const [password, setPassword] = useState("");
  const [visits, setVisits] = useState<Visit[]>([]);
  const [summary, setSummary] = useState<{ total: number; visitors: number } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadVisits(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/visits", {
        headers: { "x-admin-password": password },
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Falha ao carregar visitas");
      setSummary(data.summary);
      setVisits(data.visits);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Falha ao carregar visitas");
      setSummary(null);
      setVisits([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="visits-admin">
      <a className="back-link" href="/">voltar para a vitrine</a>
      <h1>visitas do site</h1>
      <p>O registro usa um identificador aleatório em cookie por navegador e não armazena IP ou nome.</p>
      <form className="visits-admin__form" onSubmit={loadVisits}>
        <label htmlFor="admin-password">Senha de administração</label>
        <input autoComplete="current-password" id="admin-password" onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
        <button className="uiverse-button" disabled={loading || !password} type="submit"><span>{loading ? "carregando..." : "ver visitas"}</span></button>
      </form>
      {error && <p role="alert" className="visits-admin__error">{error}</p>}
      {summary && (
        <>
          <p className="visits-admin__summary">{summary.total} visitas únicas por dia · {summary.visitors} navegadores distintos</p>
          <ol className="visits-admin__list">
            {visits.map((visit, index) => (
              <li key={`${visit.visitorId}-${visit.visitedAt}-${index}`}>
                <span>{new Date(visit.visitedAt).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" })}</span>
                <code>{visit.visitorId.slice(0, 8)}</code>
              </li>
            ))}
          </ol>
        </>
      )}
    </main>
  );
}
