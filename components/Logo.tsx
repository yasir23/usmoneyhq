import Link from "next/link";

/**
 * US Money HQ logo mark — dark-slate badge with the emerald series bars, plus the
 * wordmark. Drawn inline (not an <img>) so it inherits sizing and never blocks
 * first paint; the same geometry as public/favicon.svg so the tab icon and the
 * header can't drift apart.
 */
export default function Logo({ label = "US Money HQ", href = "/" }: { label?: string; href?: string }) {
  return (
    <Link href={href} className="brand" aria-label={label}>
      <svg className="brand-badge" viewBox="0 0 64 64" width="36" height="36" aria-hidden="true" focusable="false">
        <rect width="64" height="64" rx="14" fill="#0F172A" />
        <rect x="0" y="0" width="64" height="6" rx="3" fill="#10B981" />
        <rect x="12" y="38" width="9" height="14" rx="2" fill="#334155" />
        <rect x="27" y="29" width="9" height="23" rx="2" fill="#64748B" />
        <rect x="42" y="17" width="9" height="35" rx="2" fill="#10B981" />
        <path d="M13 27 L29 21 L40 24 L51 12" fill="none" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.55" />
      </svg>
      <span className="brand-word">
        US Money <span className="brand-hq">HQ</span>
      </span>
    </Link>
  );
}
