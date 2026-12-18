import Link from "next/link";
import { IN_SCOPE_TOOLS } from "../lib/topical";

/**
 * Site footer — dark-slate band that closes every page. It is the one place the
 * six trust/policy pages are guaranteed to be linked from, so the list here is
 * the canonical trust link set (`TRUST_LINKS`) rather than a per-page guess.
 */
const TRUST_LINKS = [
  { href: "/about", label: "About" },
  { href: "/editorial-policy", label: "Editorial Policy" },
  { href: "/methodology", label: "Methodology & Sources" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Use" },
  { href: "/disclosure", label: "Advertising Disclosure" },
];

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-brand">
              <svg className="brand-badge" viewBox="0 0 64 64" width="32" height="32" aria-hidden="true">
                <rect width="64" height="64" rx="14" fill="#1E293B" />
                <rect x="0" y="0" width="64" height="6" rx="3" fill="#10B981" />
                <rect x="12" y="38" width="9" height="14" rx="2" fill="#334155" />
                <rect x="27" y="29" width="9" height="23" rx="2" fill="#64748B" />
                <rect x="42" y="17" width="9" height="35" rx="2" fill="#10B981" />
              </svg>
              US Money HQ
            </div>
            <p className="footer-about">
              Free US financial calculators and sourced guides. Verified 2026 IRS, Federal
              Reserve and CFPB data. No account, no sign-up, nothing collected.
            </p>
          </div>
          <div>
            <h3>Popular Calculators</h3>
            {IN_SCOPE_TOOLS.slice(0, 7).map((t) => (
              <Link key={t.slug} href={`/${t.slug}`}>{t.shortTitle}</Link>
            ))}
          </div>
          <div>
            <h3>More Tools</h3>
            {IN_SCOPE_TOOLS.slice(7, 14).map((t) => (
              <Link key={t.slug} href={`/${t.slug}`}>{t.shortTitle}</Link>
            ))}
          </div>
          <div>
            <h3>Guides &amp; Data</h3>
            <Link href="/guides">All Guides</Link>
            <Link href="/guides/irs-2026-brackets">2026 Tax Brackets</Link>
            <Link href="/guides/401k-guide">401(k) Guide</Link>
            <Link href="/guides/debt-payoff-guide">Debt Payoff Guide</Link>
            <Link href="/guides/best-high-yield-savings-2026">High-Yield Savings 2026</Link>
            <Link href="/states">State Tax Data</Link>
            <Link href="/widgets">Free Embeds for Webmasters</Link>
          </div>
          <div>
            <h3>Trust &amp; Policies</h3>
            {TRUST_LINKS.map((l) => (
              <Link key={l.href} href={l.href}>{l.label}</Link>
            ))}
          </div>
        </div>

        <div className="footer-disclaimer">
          <strong>Financial disclaimer.</strong> US Money HQ publishes educational calculators and
          editorial guides, not financial, tax, legal or medical advice, and no advisor-client
          relationship is created. Results are estimates computed from the formulas and sources
          shown on each page using inputs you supply. <strong>Advertising:</strong> this site is
          free and supported by Google AdSense; advertisers have no influence over calculator
          results or editorial content. See our <Link href="/disclosure">advertising disclosure</Link>,{" "}
          <Link href="/privacy-policy">privacy policy</Link> and{" "}
          <Link href="/editorial-policy">editorial policy</Link>.
        </div>

        <div className="footer-legal">
          <p>© {new Date().getFullYear()} US Money HQ. All rights reserved.</p>
          <p>
            Contact: <a href="mailto:hello@usmoneyhq.com">hello@usmoneyhq.com</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
