import Link from "next/link";
import SpotifySection from "../components/spotify";

export default function Spotify() {
  return (
    <main className="standalone-page">
      <Link className="back-link" href="/">
        ← voltar para a vitrine
      </Link>
      <SpotifySection />
    </main>
  );
}
