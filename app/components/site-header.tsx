"use client";

import { useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLetterboxd,
  faSpotify,
  faSteam,
  faVsco,
} from "@fortawesome/free-brands-svg-icons";
import { faBook, faHouse } from "@fortawesome/free-solid-svg-icons";
import Clock from "./clock";

const internalLinks = [
  { href: "/#top", label: "início", icon: faHouse },
  { href: "/#letterboxd", label: "letterboxd", icon: faLetterboxd },
  { href: "/#spotify", label: "spotify", icon: faSpotify },
  { href: "/#livros", label: "livros", icon: faBook },
  { href: "/#jogos", label: "jogos", icon: faSteam },
];

const externalLinks = [
  { href: "https://vsco.co/andriwamorim/gallery", label: "vsco", icon: faVsco },
];

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header" id="top">
      <Link className="site-mobile-brand" href="/#top" onClick={() => setMenuOpen(false)}>
        <span className="site-mobile-brand__mark">XP.</span>
        <span>Portal</span>
      </Link>
      <Clock />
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
            <span className="uiverse-button__content">
              {link.icon && <FontAwesomeIcon icon={link.icon} aria-hidden="true" />}
              <span>{link.label}</span>
            </span>
          </Link>
        ))}
        {externalLinks.map((link) => (
          <a className="uiverse-button" href={link.href} key={link.href} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
            <span className="uiverse-button__content">
              <FontAwesomeIcon icon={link.icon} aria-hidden="true" />
              <span>{link.label}</span>
            </span>
          </a>
        ))}
      </nav>
    </header>
  );
}
