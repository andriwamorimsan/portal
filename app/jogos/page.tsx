import Link from "next/link";
import { Suspense } from "react";
import JogosSection from "../components/jogos";

export default function Jogos() {
  return (
    <main className="standalone-page">
      <Link className="back-link" href="/">
        ← voltar para a vitrine
      </Link>
      <Suspense fallback={<p>carregando jogos...</p>}>
        <JogosSection />
      </Suspense>
    </main>
  );
}
