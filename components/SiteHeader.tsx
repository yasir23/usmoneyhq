import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import Logo from "./Logo";

/**
 * Executive dark-slate header. Sticky, one flat row, no dropdowns (there are no
 * empty categories to hide behind a menu). The mobile panel is a plain conditional
 * render rather than a CSS-only checkbox hack so the toggle is a real button with
 * aria-expanded, and the panel closes on navigation.
 */
const NAV = [
  { href: "/", label: "Calculators" },
  { href: "/guides", label: "Guides" },
  { href: "/states", label: "States" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setOpen(false);
  }, [router.asPath]);

  const isActive = (href: string) =>
    href === "/" ? router.asPath === "/" || router.asPath.startsWith("/calculators") : router.asPath.startsWith(href);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />
        <nav className="nav-links" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={isActive(n.href) ? "nav-link active" : "nav-link"}>
              {n.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="nav-toggle-bar" />
          <span className="nav-toggle-bar" />
          <span className="nav-toggle-bar" />
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={isActive(n.href) ? "mobile-link active" : "mobile-link"}>
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
