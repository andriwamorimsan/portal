import Link from "next/link";
import LetterboxdSection from "../components/letterboxd";

export default function Letterboxd() {
  return (
    <main className="standalone-page">
      <Link className="back-link" href="/">
        ← voltar para a vitrine
      </Link>
      <LetterboxdSection />
    </main>
  );
}
