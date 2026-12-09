import Link from "next/link";
import type { ReactNode } from "react";

export function Wordmark() {
  return <Link href="/" className="wordmark" aria-label="VectorVerse home">
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="var(--brand)" />
      <path d="M7 9l7.5 14L25 9M14.5 23l-1-9.5L25 9" fill="none" stroke="white" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="7" cy="9" r="1.5" fill="white" /><circle cx="25" cy="9" r="1.5" fill="white" />
    </svg>
    Vector<span>Verse</span>
  </Link>;
}

export function Header({ current, children }: { current?: "studio" | "learn"; children?: ReactNode }) {
  return <header className="global-header">
    <Wordmark />
    <nav aria-label="Main navigation">
      <Link href="/studio" aria-current={current === "studio" ? "page" : undefined}>Studio</Link>
      <Link href="/learn" aria-current={current === "learn" ? "page" : undefined}>Learn</Link>
    </nav>
    <div className="header-controls">{children}</div>
  </header>;
}
