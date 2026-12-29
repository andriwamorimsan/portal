
import SiteHeader from "./components/site-header";
import JogosSection from "./components/jogos";
import LetterboxdSection from "./components/letterboxd";
import SpotifySection from "./components/spotify";
import CharacterShowcase from "./components/character-showcase";
import CatsSection from "./components/cats-section";
import GiscusComments from "./components/giscus-comments";
import BooksSection from "./components/books-section";
import { Suspense } from "react";

export default function Home() {
  return (
    <main className="home-page">
      <SiteHeader />

      <div className="page-frame">
        <section className="hero-section" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="hero-title-row">
              <p className="hero-handle">@amorim.if</p>
              <h1 id="hero-title">
                minha vitrine
              </h1>
            </div>
          </div>
          <CharacterShowcase />
        </section>

        <LetterboxdSection />
        <SpotifySection />
        <Suspense fallback={<section className="content-section" id="livros"><p>carregando livros...</p></section>}>
          <BooksSection />
        </Suspense>
        <Suspense fallback={<section className="content-section" id="jogos"><p>carregando jogos...</p></section>}>
          <JogosSection />
        </Suspense>
        <CatsSection />
        <GiscusComments />

        <a
          className="back-to-top-button"
          href="#top"
          aria-label="Voltar ao topo"
        >
          <svg
            className="back-to-top-icon"
            viewBox="0 0 384 512"
            aria-hidden="true"
          >
            <path d="M214.6 41.4c-12.5-12.5-32.8-12.5-45.3 0l-160 160c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L160 141.2V448c0 17.7 14.3 32 32 32s32-14.3 32-32V141.2L329.4 246.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-160-160z" />
          </svg>
        </a>
      </div>
    </main>
  );
}
