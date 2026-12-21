import Link from "next/link";

const links = [
  { href: "/#top", label: "início" },
  { href: "/#letterboxd", label: "letterboxd" },
  { href: "/#spotify", label: "spotify" },
  { href: "/#jogos", label: "jogos" },
];

export default function SiteHeader() {
  return (
    <header className="site-header" id="top">
      <nav aria-label="Navegação principal" className="site-nav">
        {links.map((link, index) => (
          <Link
            className={`uiverse-button ${index === 0 ? "uiverse-button--active" : ""}`}
            href={link.href}
            key={link.href}
          >
            <span>{link.label}</span>
          </Link>
        ))}
      </nav>
    </header>
  );
}
