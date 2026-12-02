import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <a className="skip" href="#content">
        本文へ
      </a>
      <p className="site-name">
        <Link href="/">政党比較</Link>
      </p>
      <nav aria-label="サイト内">
        <Link href="/about">このサイトについて</Link>
      </nav>
    </header>
  );
}
