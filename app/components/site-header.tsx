"use client";

import { useState } from "react";
import Link from "next/link";

const internalLinks = [
  { href: "/#top", label: "início" },
  { href: "/#letterboxd", label: "letterboxd" },
  { href: "/#spotify", label: "spotify" },
  { href: "/#jogos", label: "jogos" },
];

const externalLinks = [
  { href: "https://vsco.co/andriwamorim/gallery", label: "vsco" },
];

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header" id="top">
      <Link className="site-mobile-brand" href="/#top" onClick={() => setMenuOpen(false)}>
        <span className="site-mobile-brand__mark">A.</span>
        <span>amorim.andriw</span>
      </Link>
      <button
        aria-controls="site-navigation"
        aria-expanded={menuOpen}
        aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
        className="site-menu-toggle"
        onClick={() => setMenuOpen((open) => !open)}
        type="button"
      >
        <span aria-hidden="true" className={`site-menu-toggle__icon ${menuOpen ? "is-open" : ""}`}>
          <span />
          <span />
          <span />
        </span>
        <span>{menuOpen ? "fechar" : "navegar"}</span>
      </button>
      <nav aria-label="Navegação principal" className={`site-nav ${menuOpen ? "site-nav--open" : ""}`} id="site-navigation">
        {internalLinks.map((link, index) => (
          <Link
            className={`uiverse-button ${index === 0 ? "uiverse-button--active" : ""}`}
            href={link.href}
            key={link.href}
            onClick={() => setMenuOpen(false)}
          >
            <span>{link.label}</span>
          </Link>
        ))}
        {externalLinks.map((link) => (
          <a className="uiverse-button" href={link.href} key={link.href} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
            <span>{link.label}</span>
          </a>
        ))}
      </nav>
    </header>
  );
}
